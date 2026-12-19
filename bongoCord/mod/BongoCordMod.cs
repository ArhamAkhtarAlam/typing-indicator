// BongoCordMod: lets the BongoCord plugin (in Discord) and Bongo Cat (the Steam game) talk to each other.
// SPDX-License-Identifier: GPL-3.0-or-later
//
// - Writes your tap count and who's in your lobby to ~/.bongocord/state.json, once a second. Nothing goes online from here.
// - Reads ~/.bongocord/cmd.json ("pat" or "gift" one lobby member) and presses the game's own button for it.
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
        class Member { public string id; public string name; public bool chest; }
        class State { public int v = 2; public long at; public int taps; public string me; public string lobby; public List<Member> members = new List<Member>(); }
        class Cmd { public string n; public long at; public string act; public string to; public string chest; }

        const BindingFlags Hidden = BindingFlags.Instance | BindingFlags.NonPublic;
        static readonly FieldInfo Gained = typeof(Pets).GetField("_currentGained", Hidden);
        static readonly FieldInfo Ready = typeof(Pets).GetField("_init", Hidden);
        static readonly FieldInfo Clicked = typeof(OpenChestForMember).GetField("_hasClicked", Hidden);
        static readonly FieldInfo Kind = typeof(OpenChestForMember).GetField("_chestType", Hidden);

        static readonly string Dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".bongocord");
        float nextState, nextCmd;
        string lastError;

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
                if (t >= nextCmd) { nextCmd = t + 0.2f; ReadCommand(); }
                if (t >= nextState) { nextState = t + 1f; WriteState(); }
            }
            catch (Exception e)
            {
                if (e.Message != lastError) Debug.LogWarning("[BongoCord] " + e.ToString());
                lastError = e.Message;
            }
        }

        static IEnumerable<LobbyMemberInstance> Others()
        {
            foreach (var m in MultiplayerLobbyReferences.GameplayInstances.Values)
                if (m != null && m.steamUserData != null) yield return m;
        }

        static string IdOf(LobbyMemberInstance m) { CSteamID id = m.steamUserData.Data; return id.m_SteamID.ToString(); }

        // the little chest button next to someone's cat, if it's showing (= their chest is ready).
        // want: "item", "emote", or null for whichever is ready (item chest first)
        static OpenChestForMember ChestOf(LobbyMemberInstance m, string want)
        {
            OpenChestForMember found = null;
            foreach (var c in m.GetComponentsInChildren<OpenChestForMember>(false))
            {
                if (!c.isActiveAndEnabled || (bool)Clicked.GetValue(c)) continue;
                var kind = (ChestType)Kind.GetValue(c) == ChestType.Emote ? "emote" : "item";
                if (kind == want || (want == null && kind == "item")) return c;
                if (want == null) found = c;
            }
            return found;
        }

        void WriteState()
        {
            var pets = Pets.Instance;
            if (pets == null || !(bool)Ready.GetValue(pets)) return;   // Steam hasn't sent the count yet
            var s = new State { at = Now(), taps = (int)Gained.GetValue(pets), me = SteamUser.GetSteamID().m_SteamID.ToString() };
            var lobby = LobbyData.Current;
            if (lobby.IsValid)
            {
                CSteamID id = lobby;
                s.lobby = id.m_SteamID.ToString();
                foreach (var m in Others()) s.members.Add(new Member { id = IdOf(m), name = m.steamUserData.Data.Name, chest = ChestOf(m, null) != null });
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

        static string Do(Cmd c)
        {
            if (!LobbyData.Current.IsValid) return "no-lobby";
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
                    if (c.chest != null && c.chest != "item" && c.chest != "emote") return "error";
                    var chest = ChestOf(m, c.chest);
                    if (chest == null) return "chest-not-ready";
                    chest.OnClicked();
                    return (bool)Clicked.GetValue(chest) ? "ok" : "too-expensive";
                }
                return "error";
            }
            return "not-here";
        }
    }
}
