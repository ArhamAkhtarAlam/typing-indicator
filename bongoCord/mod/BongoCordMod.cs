// BongoCordMod: lets the BongoCord plugin (in Discord) and Bongo Cat (the Steam game) talk to each other.
// SPDX-License-Identifier: GPL-3.0-or-later
//
// - Writes your tap count and who's in your lobby to ~/.bongocord/state.json, once a second. Nothing goes online from here.
//   What you say in the lobby chat is in there for 15 seconds too (only your own messages), so the plugin can post it.
// - Reads ~/.bongocord/cmd.json ("pat" or "gift" one lobby member or yourself, "say" something, or "quit") and presses the
//   game's own button for it.
//   So the game's own rules stay: gifts cost you the normal price, and only work when their chest is ready.
//
// Build (needs the game's own DLLs, so it can't be built on GitHub): see build.sh next to this file.

using System;
using System.Collections.Generic;
using System.IO;
using System.Reflection;
using BongoCat;
using BongoCat.Multiplayer;
using Heathen.SteamworksIntegration;
using Newtonsoft.Json;
using Steamworks;
using UnityEngine;

namespace BongoCord
{
    public class Link : MonoBehaviour
    {
        class Member { public string id; public string name; public List<string> chests; }
        class State { public int v = 5; public long at; public int taps; public string me; public string lobby; public List<Member> members = new List<Member>(); public List<Line> chat; }
        class Line { public long n; public string text; }
        class Cmd { public string n; public long at; public string act; public string to; public string chest; public string text; }

        const BindingFlags Hidden = BindingFlags.Instance | BindingFlags.NonPublic;
        static readonly FieldInfo Gained = typeof(Pets).GetField("_currentGained", Hidden);
        static readonly FieldInfo Ready = typeof(Pets).GetField("_init", Hidden);
        static readonly FieldInfo Clicked = typeof(OpenChestForMember).GetField("_hasClicked", Hidden);
        static readonly FieldInfo Kind = typeof(OpenChestForMember).GetField("_chestType", Hidden);

        static readonly FieldInfo Target = typeof(OpenChestForMember).GetField("_targetUser", Hidden);
        static readonly FieldInfo Shown = typeof(OpenChestForMember).GetField("_setChestActive", Hidden);
        static readonly FieldInfo Key = typeof(SetActiveBasedOnLobbyMemberValue).GetField("_key", Hidden);
        static readonly FieldInfo Data = typeof(SetActiveBasedOnLobbyMemberValue).GetField("_lobbyMemberData", Hidden);

        static readonly FieldInfo Item = typeof(Shop).GetField("_shopItem", Hidden);
        static readonly FieldInfo Opening = typeof(Shop).GetField("_openingChest", Hidden);
        static readonly FieldInfo MainCat = typeof(Vfx.CatSpeech).GetField("_isMainCat", Hidden);
        static readonly FieldInfo MaxChars = typeof(Vfx.CatSpeech).GetField("_maxChars", Hidden);

        static readonly string Dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".bongocord");
        float nextState, nextCmd;
        string lastError;
        SteamMultiplayer listening;
        readonly List<Line> chat = new List<Line>();
        static string fromDiscord;   // said through the plugin: already in Discord, don't send it back
        static long fromDiscordAt;

        // the game calls this when it starts (it's listed in RuntimeInitializeOnLoads.json)
        public static void Boot()
        {
            var go = new GameObject("BongoCord");
            DontDestroyOnLoad(go);
            go.AddComponent<Link>();
        }

        static long Now() { return DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(); }

        void Update()
        {
            var t = Time.unscaledTime;
            // never let a mistake in here bother the game
            try
            {
                if (SteamMultiplayer.Instance != null && SteamMultiplayer.Instance != listening) Listen();
                if (t >= nextCmd) { nextCmd = t + 0.2f; ReadCommand(); }
                if (t >= nextState) { nextState = t + 1f; WriteState(); }
            }
            catch (Exception e)
            {
                if (e.Message != lastError) Debug.LogWarning("[BongoCord] " + e.ToString());
                lastError = e.Message;
            }
        }

        // the lobby sends everyone's messages back, yours too: only listen to yours
        void Listen()
        {
            var game = SteamMultiplayer.Instance;
            if (game.OnChatReceived == null) return;
            game.OnChatReceived.Register(SteamUser.GetSteamID(), OnMyChat);
            listening = game;
        }

        void OnMyChat(string text)
        {
            if (text == fromDiscord && Now() - fromDiscordAt < 10000) { fromDiscord = null; return; }
            var n = Now();
            if (chat.Count > 0 && n <= chat[chat.Count - 1].n) n = chat[chat.Count - 1].n + 1;
            chat.Add(new Line { n = n, text = text });
            nextState = 0;   // tell the plugin right away
        }

        static IEnumerable<LobbyMemberInstance> Others()
        {
            foreach (var m in MultiplayerLobbyReferences.GameplayInstances.Values)
                if (m != null && m.steamUserData != null) yield return m;
        }

        static string IdOf(LobbyMemberInstance m) { CSteamID id = m.steamUserData.Data; return id.m_SteamID.ToString(); }

        // The little chest buttons next to people's cats. They aren't always inside the cat itself, so look everywhere
        static OpenChestForMember[] AllChests() { return FindObjectsByType<OpenChestForMember>(FindObjectsInactive.Include, FindObjectsSortMode.None); }

        static string KindOf(OpenChestForMember c) { return (ChestType)Kind.GetValue(c) == ChestType.Emote ? "emote" : "item"; }

        static bool IsFor(OpenChestForMember c, LobbyMemberInstance m)
        {
            var user = Target.GetValue(c) as SteamUserData;
            if (user != null) { CSteamID id = user.Data; if (id.m_SteamID.ToString() == IdOf(m)) return true; }
            return c.transform.IsChildOf(m.transform);
        }

        // what their game told the lobby: the same value the button itself goes by
        static bool IsReady(OpenChestForMember c)
        {
            var shown = Shown.GetValue(c) as SetActiveBasedOnLobbyMemberValue;
            var data = shown == null ? null : Data.GetValue(shown) as SteamLobbyMemberData;
            if (data == null) return c.isActiveAndEnabled;
            bool ready;
            return bool.TryParse(data.Data[(string)Key.GetValue(shown)], out ready) && ready;
        }

        // want: "item", "emote", or null for whichever is ready (item chest first)
        static OpenChestForMember ChestOf(LobbyMemberInstance m, string want)
        {
            OpenChestForMember found = null;
            foreach (var c in AllChests())
            {
                if (!IsFor(c, m) || (want != null && KindOf(c) != want) || !IsReady(c) || (bool)Clicked.GetValue(c)) continue;
                if (want != null || KindOf(c) == "item") return c;
                found = c;
            }
            return found;
        }

        static void Explain(LobbyMemberInstance m)
        {
            foreach (var c in AllChests())
                Debug.Log("[BongoCord] chest: " + KindOf(c) + ", theirs " + IsFor(c, m).ToString() + ", ready " + IsReady(c).ToString() + ", showing " + c.isActiveAndEnabled.ToString()
                    + ", clicked " + Clicked.GetValue(c).ToString() + ", inside the cat " + c.transform.IsChildOf(m.transform).ToString());
        }

        void WriteState()
        {
            var pets = Pets.Instance;
            if (pets == null || !(bool)Ready.GetValue(pets)) return;   // Steam hasn't sent the count yet
            var s = new State { at = Now(), taps = (int)Gained.GetValue(pets), me = SteamUser.GetSteamID().m_SteamID.ToString() };
            chat.RemoveAll(l => s.at - l.n > 15000);
            s.chat = chat;
            var lobby = LobbyData.Current;
            if (lobby.IsValid)
            {
                CSteamID id = lobby;
                s.lobby = id.m_SteamID.ToString();
                var all = AllChests();
                foreach (var m in Others())
                {
                    var ready = new List<string>();
                    foreach (var c in all) if (IsFor(c, m) && IsReady(c) && !(bool)Clicked.GetValue(c)) ready.Add(KindOf(c));
                    s.members.Add(new Member { id = IdOf(m), name = m.steamUserData.Data.Name, chests = ready });
                }
            }
            Save("state.json", s);
        }

        static void Save(string name, object o)
        {
            Directory.CreateDirectory(Dir);
            File.WriteAllText(Path.Combine(Dir, name), JsonConvert.SerializeObject(o));
        }

        void ReadCommand()
        {
            var file = Path.Combine(Dir, "cmd.json");
            if (!File.Exists(file)) return;
            Cmd c = null;
            try { c = JsonConvert.DeserializeObject<Cmd>(File.ReadAllText(file)); }
            finally { File.Delete(file); }   // once only, whatever happens
            if (c == null || Math.Abs(Now() - c.at) > 5000) return;
            string result;
            try { result = Do(c); }
            catch (Exception e) { Debug.LogWarning("[BongoCord] " + e.ToString()); result = "error"; }
            Save("result.json", new { c.n, result });
        }

        static string PatMe()
        {
            if (!SettingsManager.Instance.ReceivePats.Value) return "pats-off";
            Cat.Instance.catPatter.GetPat(1);
            return "ok";
        }

        static bool CanOpen(Shop shop) { return shop != null && shop.ChestIsReady && !(bool)Opening.GetValue(shop); }

        // the same as clicking your own chest
        static string GiftMe(string want)
        {
            var shop = want == "emote" || (want == null && !CanOpen(Shop.NormalShop)) ? Shop.EmoteShop : Shop.NormalShop;
            if (!CanOpen(shop)) return "chest-not-ready";
            if (!((ShopItem)Item.GetValue(shop)).CanBuy()) return "too-expensive";
            shop.OnClick();
            return (bool)Opening.GetValue(shop) ? "ok" : "chest-not-ready";
        }

        static string Say(string text)
        {
            if (string.IsNullOrEmpty(text)) return "error";
            foreach (var cat in FindObjectsByType<Vfx.CatSpeech>(FindObjectsInactive.Include, FindObjectsSortMode.None))
            {
                if (!(bool)MainCat.GetValue(cat)) continue;
                var max = (int)MaxChars.GetValue(cat);
                if (max > 0 && text.Length > max) return "too-long:" + max.ToString();
                fromDiscord = text;
                fromDiscordAt = Now();
                cat.SendSpeech(text);
                return "ok";
            }
            return "error";
        }

        static string Do(Cmd c)
        {
            if (c.chest != null && c.chest != "item" && c.chest != "emote") return "error";
            if (c.act == "quit") { Application.Quit(); return "ok"; }   // the normal way, so the game saves first
            if (c.to == "me") return c.act == "pat" ? PatMe() : c.act == "gift" ? GiftMe(c.chest) : "error";
            if (!LobbyData.Current.IsValid) return "no-lobby";
            if (c.act == "say") return Say(c.text);
            foreach (var m in Others())
            {
                if (IdOf(m) != c.to) continue;
                if (c.act == "pat")
                {
                    if (!SettingsManager.Instance.ReceivePats.Value) return "pats-off";   // the game won't send any either
                    m.Patter.Pat();
                    return "ok";
                }
                if (c.act == "gift")
                {
                    var chest = ChestOf(m, c.chest);
                    if (chest == null) { Explain(m); return "chest-not-ready"; }
                    chest.OnClicked();
                    return (bool)Clicked.GetValue(chest) ? "ok" : "too-expensive";
                }
                return "error";
            }
            return "not-here";
        }
    }
}
