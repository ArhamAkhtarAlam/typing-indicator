# typing-indicator 🐱

A Vencord plugin (**TypingVerbs**) that turns **"Alex is typing..."** into **"Alex is meowing..."**. Everyone picks their own verb, and a shared server syncs them, so everyone running the plugin sees everyone else's verb.

```
Alice and Bob are meowing, Carol is barking...
```

People without the plugin see the normal "is typing".

## Install

You need [Node.js 22+](https://nodejs.org) and [git](https://git-scm.com). The installer sets up a Vencord source build if you don't have one (custom plugins need one), adds the plugin, builds everything, and patches Discord.

**macOS / Linux** (in Terminal):

```bash
curl -fsSL https://raw.githubusercontent.com/ArhamAkhtarAlam/typing-indicator/main/install.sh | bash
```

**Windows** (in PowerShell):

```powershell
irm https://raw.githubusercontent.com/ArhamAkhtarAlam/typing-indicator/main/install.ps1 | iex
```

**Windows, no building** (no git or Node.js needed, and works when Windows blocks the normal installer with a *"blocked by your organization's Device Guard policy"* error): downloads a ready-made Vencord with all four plugins, asks you to quit Discord, patches it and starts it again. It also puts a **Fix Discord** button on your desktop for after Discord updates.

```powershell
irm https://raw.githubusercontent.com/ArhamAkhtarAlam/typing-indicator/main/install-prebuilt.ps1 | iex
```

Want [QuestCompleter](https://github.com/itskonv1/QuestCompleter) too (someone else's plugin that does Discord Quests for you; against Discord's rules, so your account could get flagged)? Ask for it, it's never added by itself:

```powershell
$env:QUESTS="1"; irm https://raw.githubusercontent.com/ArhamAkhtarAlam/typing-indicator/main/install-prebuilt.ps1 | iex
```

After that it stays when you run the installer again or use **Fix Discord**. To take just QuestCompleter out again, run it with `$env:QUESTS="0"`.

Want **Timezones** (from [Equicord](https://github.com/Equicord/Equicord); shows people's local time on their profile and next to their messages)? Also only if you ask for it:

```powershell
$env:TIMEZONES="1"; irm https://raw.githubusercontent.com/ArhamAkhtarAlam/typing-indicator/main/install-prebuilt.ps1 | iex
```

It stays the same way, `$env:TIMEZONES="0"` takes it out, and you can have both. It loads timezones people have saved from `timezone.creations.works` (run by one of its makers, not us); to only use the ones you set yourself (right-click someone → **Set Local Timezone**), turn off *Use Database* in its settings.

The normal Windows installer switches to this by itself if git/Node.js are missing or the build gets blocked. The ready-made build is rebuilt by GitHub Actions on every change and once a day (the `prebuilt` release). To take Vencord out again: `$env:UNINSTALL="1"; irm https://raw.githubusercontent.com/ArhamAkhtarAlam/typing-indicator/main/install-prebuilt.ps1 | iex`.

Then:

1. Fully quit Discord and reopen it.
2. **Settings → Vencord → Plugins**: turn **off** `TypingTweaks` (it clashes) and turn **on** `TypingVerbs`.
3. Click the cog next to TypingVerbs and type your verb, e.g. `meowing`.

To update, run the installer again. Vencord lives in `~/Vencord`; set `VENCORD_DIR` to use a different folder. Vesktop users: run with `SKIP_INJECT=1`, then set Vesktop's *Vencord Location* to `~/Vencord/dist`.

### Settings

| Setting | What it does |
|---|---|
| Verb | Your verb (empty = normal "typing") |
| Server URL | The sync server. Leave it as is to share verbs with everyone else using the default. |
| Fallback verb | What *you* see for people without a verb (set it to `meowing` to make everyone a cat) |
| Role colors | Colour names by their role colour |

## Bonus plugin: RandomUwU

Every message you send has a 1% chance of getting uwuified ("Hello I really love this" becomes "Hewwo I weawwy wuv dis owo"). Links, mentions, emojis and code are left alone. You can change the chance and turn the faces off in its settings.

**Levels:** pick how uwu it gets: *light* (hewwo), *medium* (h-hewwo, dis is nyice) or *extreme* (\*huggles you\* H-h-hewwo, w-wat do yuw dink? >w<). The random messages and the trap each have their own level.

**Friend trap (off by default):** turn on *Let friends type !uwu* in RandomUwU's settings. When a friend sends `!uwu` (in a server they have to tag you: `!uwu @you`), your next message **in that channel** gets uwuified at the trap level (extreme by default), and you can't stop it. There's no warning, you just find out. Traps are saved, so restarting Discord doesn't get you out. To fight back, send `!dodge`: it's a gamble (30% by default). If it works, every trap in that channel is cleared and you send a dodge message; if it fails you send an uwuified "\*twips and fawws\*" and get one *more* trap. After any dodge your legs are tired for a random 3–10 minutes, and dodging while tired always fails. It looks the same whether or not you were trapped, so you can't use it to check. Traps stack: every extra `!uwu` adds one more uwuified message, and a friend can pile on several at once with a number: `!uwu @you x10` adds 10. Up to 20 always stick; past that each extra one has a growing chance to fizzle (4% for the 21st, 40% by the 30th, at most 90%), so huge stacks get unpredictable. There's a hard limit of 100 per channel and 100 per `!uwu`. Both numbers can be changed in *wobbleAt* and *stackLimit*. **`!escape`** is the hard way out: only you see it, and you have to type 3 random codes in a row (like `PXtNDA`, capitals matter), 10 seconds each. The codes have invisible characters between the letters, so copy-pasting fails. Get all 3 right and every trap in the channel is gone (and you send "uwus removed"). One mistake, a slow answer or a paste gives you 3 more traps, and nothing is sent. Win or lose, you can't try again for 30 minutes. The rounds, seconds and wait can be changed in the settings. If *Only these people can use !uwu* is empty, anyone can do it; to limit it, put user IDs there (right-click someone, then Copy User ID; needs Developer Mode).

## Bonus plugin: AutoMeow

Adds a paw button to the chat bar. Every click sends a meow (meow, mrow, maiw, meuw, miau...; sometimes mrrrp, nya~ or *purrs*), so you can spam-click it. **Hold** the paw for a combo: one message with a burst like `meow meow MEOW mrrrp!` (3 to 6 sounds, changeable in *comboMax*), so Discord's slowdown doesn't kick in. Right-click the paw to switch mode: **cat**, **dog** (ruff, woof, bork, awoo, (ᵔᴥᵔ)...; sometimes *wags tail* or ૮ ・ﻌ・ა), **fox** (yip, ack, kyuu...), **bird** (tweet, chirp, coo...), **protogen** (beep, boop, bzzt, :3...; sometimes *visor flickers* or [ERROR: too cute]) or **mixed** (a random one each click). In its settings you can edit every list (comma-separated) to add your own variations, change how often the rare ones show up, and turn off the random stretching (meeeow, WOOF, yip~). Dog lists by a friend.

**Animal translator (built in):** type a message, then click the **paw** instead of pressing Enter. Everyone sees what looks like a normal meow (`mraoow MIAW?`), but your real message is hidden inside it in invisible characters, and anyone else with AutoMeow sees it underneath ("🐱 Cat → English: hi bestie, see you at 8"). It uses the paw's current mode (cat, dog, fox, bird, protogen, or a random one in *mixed*). With an empty chat box the paw just meows like before. You can also start a message with `!cat`, `!dog`, `!fox`, `!bird` or `!protogen` (`!dog see you at 8`), or turn on *speakAll* in the settings to send everything this way. Paw-translated messages aren't sent as a reply, so use `!cat` if you're replying to someone.

How it hides the text: Discord keeps some zero-width characters that are never drawn (the same ones the InvisibleChat plugin uses). There are 6 of them, so the message (plus which animal, plus a 2-byte checksum) is written as one big number in base 6, one invisible character per digit, slipped in after the first word. That fits about 600 letters per message (longer ones aren't sent, so you can shorten them). It's a secret language, not encryption: anyone with AutoMeow can read it. Mentions inside don't ping. AutoMeow now also always sends `~` as `\~`, so two of them never turn into strikethrough.

**Paw badge:** messages AutoMeow sends (paw meows, combos and translations) carry a tiny invisible signature (3 invisible characters), and AutoMeow shows a 🐾 next to the name of anyone whose messages have it, so you can tell who can read your secret meows. Your normal messages are never changed, so bots that need an exact word (like Cat Bot's `cat`) still work. It remembers people between restarts, so a friend gets the 🐾 after their first paw click. You can turn off signing or the badges in the settings.

Windows, this plugin only:

```powershell
$env:PLUGINS="autoMeow"; irm https://raw.githubusercontent.com/ArhamAkhtarAlam/typing-indicator/main/install.ps1 | iex
```

## Bonus plugin: SillySpeak

Talk like a **caveman**, a **pirate**, **Shakespeare** or a **tsundere**:

- 🦴 Caveman: "i'm going to the store, do you want food?" → "me go store, you want food? ugh."
- 🏴‍☠️ Pirate: "hey can you send me the notes for chemistry" → "Ahoy, can ye send me th' notes fer chemistry"
- 🎭 Shakespeare: "are you coming tomorrow?" → "Art thou coming on the morrow? Pray, tell!", "you know what i mean" → "Thou knowest what I mean! Mark my words!". With the AI on (below) it gets properly dramatic: "it's not confusing, you just don't get it" → "Confusing? Nay, 'tis but thy understanding that faileth, for the truth shineth bright before thee!"
- 💢 Tsundere (idea by a friend): "can you send me the notes for chemistry" → "C-can you send me the notes for chemistry? N-not that I need you to or anything!", "i miss you so much" → "I didn't miss you so much, baka! ...okay, maybe a little"

Click its speech-bubble button in the chat bar to turn it on for every message (it turns yellow while on), and right-click it to switch voice. Or start one message with `!caveman`, `!pirate`, `!shakespeare` or `!tsun` (`!pirate where are you`). It's random, so the same message comes out a bit differently each time. Without an AI it's all rules, so it's instant. Commands (`!uwu`, `/...`), links, @mentions, emojis and `code` are left alone.

**Tsundere** keeps your meaning: it goes sentence by sentence and knows a lot of phrases (thanks, sorry, love/like/miss you, compliments, are you ok, where are you, wyd, i'm tired, i like/hate/want, let's, can you, please, gg, congrats, happy birthday, brb, idk, hi, bye, goodnight, lol...). For anything else it checks whether it's a question, so questions stay questions ("What time is it? J-just asking!"). In the settings you can pick how tsundere: *a little*, *normal* or *MAXIMUM BAKA*. (It used to be its own plugin, TsundereTranslator; your settings for it move over by themselves.)

**AI (optional, for Shakespeare and tsundere):** pick an AI in the *ai* setting. Shakespeare then always goes through the AI (it writes real dramatic Shakespeare; the rules can only swap words), and tsundere uses it for the messages its rules don't know. Caveman and pirate always use the rules. The rules still handle everything they have a phrase for (thanks, sorry, can you..., hi, gg...), instantly; the AI only gets the rest. It understands context much better ("i think i left my charger at your house" → "I-I think I left my charger at your house... it's not like I'm worried or anything! Hmph."). Choices:

- **Ollama**: an AI on your own computer, so nothing leaves it. The default model is `qwen2.5:7b` (`ollama pull qwen2.5:7b`), about 1–4 seconds per message on a recent Mac. It can also be another computer that's always on, like a **Raspberry Pi**: set *ollamaUrl* to `http://<the Pi's IP>:11434`, start Ollama on the Pi with `OLLAMA_HOST=0.0.0.0` so it can be reached, and use a small model like `qwen2.5:1.5b` in *ollamaModel*.
- **Groq**: free, and very fast. Get a key at console.groq.com and paste it into *apiKey*.
- **Google Gemini**: free, with a key from aistudio.google.com. On the free tier Google may use your messages to improve its AI.
- **OpenRouter**: free models with a key from openrouter.ai, but only about 50 messages a day.

With an online one, your translated messages are sent to that service. The key is saved in Vencord's settings on your computer and only sent to the service you picked. *onlineModel* picks the model; leave it empty for the default.

*aiDelivery* decides when your message goes out:

- **Wait for the AI** (the default): waits up to *aiTimeout* (8 seconds), then sends.
- **Send right away, edit later**: sends your message exactly as typed, then edits it to the tsundere version when the AI answers (it shows "edited"). This is the one for a slow AI like a Pi, which can take a while.

If the AI fails (not running, too slow, out of free uses, wrong key, or its answer drops or makes up a link or @mention, or changes a number), the rules translate that message instead, and a popup tells you why. Messages with `code` always use the rules.

Windows, this plugin only:

```powershell
$env:PLUGINS="sillySpeak"; irm https://raw.githubusercontent.com/ArhamAkhtarAlam/typing-indicator/main/install.ps1 | iex
```

## Bonus plugin: MessageFX

Messages that edit themselves. Start a message with one of these:

- `!load i have news`: sends "⏳ Loading message… `[░░░░░░░░░░]` 0%", fills up the bar (sometimes with a fake "⚠️ Error: message too powerful. Retrying…"), gets stuck at 99% for a bit, then shows your message.
- `!drama i got a 95 on the test`: shows up a few words at a time ("i got…", "i got a 95…").
- `!decode meet at 8`: starts as glitchy symbols (`▞▒!▓ =$ ¤`) that decode into your message.
- `!countdown we won`: 3️⃣, 2️⃣, 1️⃣, then your message.
- `!boom 10 delete this later`: your message with "💣 self-destructs in 10s" under it, then it turns into "💥 *This message has self-destructed.*" (3 to 600 seconds, 10 by default).
- `!swap i love you >> ok`: sends "i love you", and once they've had time to read it (3 to 20 seconds depending on how long it is, or set it yourself, anywhere from 0.1 to 60 seconds: `!swap 8 i love you >> ok`, `!swap 0.1 i love you >> ok`), it quietly turns into "ok". Discord still shows a small "(edited)", notifications show the first part, and anyone with a message-logger plugin can see the original.
- 🎄 `!gift @friend`: "🎁 **A present for @friend!** 🎀 unwrapping…", then *rip… tear…*, then what's inside: something random (a lump of coal, socks again, a $0 gift card, a licked candy cane…) or what you say (`!gift @friend a hug`). Works without an @ too.
- 🎄 `!santa @friend`: "🎅 Santa is checking his list… making a list… checking it twice…", then whether they're on the **NAUGHTY** or **NICE** list, with a reason ("reason: said \"brb\" in October"). Same person, same answer all day. To decide yourself: `!naughty @friend ate my fries` or `!nice @friend`.
- `!fx`: shows the list (only to you).

Links, @mentions and emojis stay intact, but @mentions inside these don't ping (Discord only pings for what's in a message when it's first sent; `!swap`'s first part and the @ in the jolly ones do ping). The edits are spaced out so Discord's edit limits don't kick in. Works with RandomUwU: a trap still gets you, it uwuifies the message that gets revealed.

Windows, this plugin only:

```powershell
$env:PLUGINS="messageFx"; irm https://raw.githubusercontent.com/ArhamAkhtarAlam/typing-indicator/main/install.ps1 | iex
```

## Bonus plugin: BlueStatus

A 5th status: **blue**. *You will appear blue.* (Idea from a friend's meme.)

Open your status menu (click your avatar in the bottom left) and pick **Blue**, right under Invisible. You're set to Online for real, and:

- **Your profile picture turns a bit blue, for everyone on Discord** (it really changes your avatar). Your original is saved on your computer and goes back on as soon as you stop being blue. If you change your avatar yourself while blue, yours is kept. Animated avatars are still while you're blue and move again afterwards. Change how blue in *tint* (40% by default), or turn it off with *blueAvatar*. The blue copies don't stay in Discord's "recent avatars" (the last 6 you used): your original is picked back from that list and the blue one is deleted from it. Discord only allows a few avatar changes in a short time, so flipping blue on and off quickly can fail (you'll get a popup).
- **Everyone who also has BlueStatus sees a 🔵 blue dot** on you instead of the green one: in the member list, DMs, profiles. People without the plugin just see you Online.

Picking any other status turns blue off. There's also a switch for it in BlueStatus's settings, and you can change the shade of blue.

It uses the TypingVerbs server to share who's blue, with the same account (if you have TypingVerbs, they share the secret token). It checks the avatars on your screen every few seconds and remembers the answers for 2 minutes, so someone going blue can take a moment to show up. People with a default Discord avatar (no picture of their own) stay green, because the blue dot is matched by the user ID in the avatar picture's address.

Windows, this plugin only:

```powershell
$env:PLUGINS="blueStatus"; irm https://raw.githubusercontent.com/ArhamAkhtarAlam/typing-indicator/main/install.ps1 | iex
```

## Bonus plugin: ProfileSlots

Save your whole look as a named slot and switch between looks in one go: avatar, banner, display name and its style (font, effect, colours), avatar decoration, nameplate, server tag, bio, pronouns and profile colours.

- `!slot save normal`: saves how you look right now as "normal"
- `!slot spooky`: switches to your "spooky" look. Your look right before is saved as "before switch", so `!slot before switch` always takes you back
- `!slot list` / `!slot delete spooky`

There's also a list in the plugin's settings with Switch and Delete buttons. Only you see what the commands answer; nothing gets sent to the chat. Slots are saved on your computer. Switching only sends what's different, picks avatars back from Discord's "recent avatars" when they're there (so the list doesn't fill up), and if Discord refuses something (a decoration you don't own anymore, or something that needs Nitro) the rest still switches and it tells you what didn't. It only ever changes your own profile.

Windows, this plugin only:

```powershell
$env:PLUGINS="profileSlots"; irm https://raw.githubusercontent.com/ArhamAkhtarAlam/typing-indicator/main/install.ps1 | iex
```

## Bonus plugin: DogClicker

Send `!click @friend` and a dog clicker sound plays for them (good friend!). Only the person who got clicked hears it, from any channel, and they need the plugin too. You can ping more than one person. In the settings you can change the volume and test the sound.

Windows, this plugin only:

```powershell
$env:PLUGINS="dogClicker"; irm https://raw.githubusercontent.com/ArhamAkhtarAlam/typing-indicator/main/install.ps1 | iex
```

## Bonus plugin: JollyMode

Two halves that go together 🎄. Only you see them, you can click through all of it, and each works without the other.

**The CSS**: snow, twinkling fairy lights, Santa hats on everyone's profile picture, a waving snowman and Christmas red buttons. Copy everything in [extras/jolly.css](extras/jolly.css) into **Settings → Vencord → Themes → Edit QuickCSS**. To drop a part, delete from its heading to the next one; after Christmas, delete all of it.

On Windows, this does both halves at once: it installs the plugins and puts jolly.css in Vencord's themes folder. Then turn on **Jolly Mode** in **Settings → Vencord → Themes**, and **JollyMode** in **Plugins**:

```powershell
$env:JOLLY="1"; irm https://raw.githubusercontent.com/ArhamAkhtarAlam/typing-indicator/main/install-prebuilt.ps1 | iex
```

**The plugin**: the snowman tells you how many sleeps til Christmas when Discord starts (or always), and when someone in the chat you're looking at says something jolly ("merry christmas", "jolly", "ho ho ho", 🎄, 🎅...) he hops and throws confetti. Both can be turned off in the settings.

Windows, this plugin only:

```powershell
$env:PLUGINS="jollyMode"; irm https://raw.githubusercontent.com/ArhamAkhtarAlam/typing-indicator/main/install.ps1 | iex
```

## Bonus plugin: MultiplayerOneko

[oneko](https://github.com/adryd325/oneko.js) (the cat that chases your mouse, also in Vencord as *oneko*), but multiplayer 🐈🐈. Friends who have this plugin run around on your screen too, each chasing their own mouse.

- **Pet them:** rub your mouse on a cat. It gets hearts on both screens, and its owner sees who did it. `!pet @friend` in chat works too.
- **Pick your animal:** cat, dog, fox, bunny, bear, mouse or goat. Or a catboy, catgirl, foxboy, foxgirl, dogboy, doggirl, bunnyboy, bunnygirl, furry or protogen (each with their own clothes, hair and eyes, but you can swap the outfit and hairstyle and pick a skin colour in the settings). They come in 28 colours: light and dark ones, and rainbow 🌈. Friends see your pick too.
- **Fur patterns:** tabby, tuxedo, siamese, calico, tortoiseshell, cow patches, leopard and white socks, in the colours real cats have or your own. They work on every animal.
- **Typing:** while you type, your animal gets out a tiny keyboard and types too, also while it runs after your mouse. Friends in the same chat see it. Type a lot faster than you normally do or IN ALL CAPS and it smashes the keyboard. (It learns how fast you normally type in a minute or so. It only remembers that one number, and only on your computer.)
- **Wear something:** a Santa hat, bow, scarf, sunglasses, crown, fedora, top hat, beanie, cowboy hat, wizard hat, party hat, halo, flower crown, angel wings, a collar with a bell (it swings, but makes no sound), maid cap, baseball cap, fox mask, hair flower, propeller hat, straw hat, beret, knight's helmet, sailor hat, frog hood, nightcap, pirate hat or chef's hat. "Whatever goes with the outfit" picks the one that matches. In a voice chat they put on headphones, and their mouth moves when you talk.
- **Everything in one place:** just `!emote` shows you all of them.
- **Yarn:** `!emote throw` throws a ball of yarn and everyone's animals race to it. A dog brings it back to you.
- **Snacks:** `!emote feed @friend` (or just `!emote feed` for your own). Everyone gets what their animal likes, and more than two makes them chonky for a while.
- **Snowball fight:** `!emote snowball @friend`. The loser gets buried in snow.
- **Pillow fight, stack and hot potato:** `!emote pillow @friend`, `!emote stack @friend @friend` (a wobbly tower, until someone sneezes) and `!emote potato @friend` (a bomb goes round until it blows up on someone). More friends work too.
- **Cardboard mech:** `!emote mech @friend` and you climb into a robot made of boxes. You do the arms, your friend does the legs, and it goes badly.
- **Steal:** `!emote steal @friend` takes what their animal wears. They get it back by catching your animal with theirs. If they're napping (or Discord is minimised), your animal sneaks up on tiptoe and nobody chases it: they only find out when they wake up, and then they have 3 minutes to catch you.
- **Laser pointer:** `!emote laser` makes your mouse a red dot for 10 seconds, and all animals go after it.
- **Cute:** `!emote nuzzle @friend`, `!emote flower @friend` (they wear it for two minutes, or until they type `!emote flower off`), `!emote purr` and `!emote butterfly`.
- **Anime:** `!emote beam @friend`, `!emote senpai @friend`, `!emote powerup` and `!emote clones` (6 of them, or as many as you want: `!emote clones 20`, up to 60).
- **Rain:** `!emote rain @friend` and you get caught in the rain together, until your animal comes back with an umbrella to share. `!emote rain` alone gives you your own grumpy cloud. (Idea by a friend!)
- **Games you really play:** `!emote tug @friend` (tug of war, mash the button to pull) and `!emote rps @friend` (rock paper scissors, first to win 2). In `!emote dodge` your animal runs after your mouse and you dodge lasers, alone for a record or with `@friend` to see who lasts longer. Your friend has to click *Yes*. Ping more friends and whoever says yes first plays. Everyone else gets asked if they want to watch, or picks always or never in the settings.
- **Letters:** `!emote letter @friend you're silly`. Your animal brings them an envelope, and only they can open it (and write back). Up to 300 characters.
- **More outfits:** besides everyone's own clothes there's a wizard, knight, sailor uniform, frog onesie, pyjamas, pirate, chef and Santa, for all the ones on two legs except the protogen.
- **Outfits do things:** when the ones on two legs are bored, they do what goes with their clothes. The maid sweeps or serves tea, the hoodie plays a game, the overalls water a flower, the frog tries to catch a fly... `!emote outfit` does it right away. With `!emote outfit @friend` they share it: tea for two, a campfire, a game against each other...
- **Sprint:** `!emote sprint @friend` (or alone, for your best time). Mash the button and your animals race to a flag at the bottom of the screen.
- **Fishing:** `!emote fish` puts a little pond on your screen. Your animal walks over and sits down with a fishing rod, and you click the water when the bobber goes under. There are 40 things to catch, from a soggy sock to a golden crown, in a fish book that remembers them. **Show friends** and your animal holds it up for everyone. **Idle** (or `!emote fish idle`) lets it fish by itself, slower, and moves the pond to a corner so it isn't in your way. Hold your mouse on it and it turns see-through, and you can click what's behind it. That also works while Discord is minimised: your animal dozes at the pond, and when you're back you see what it caught. `!emote fish off` stops.
- **Fishing together:** friends see your pond with a sign that you're fishing. They click **Join** (or `!emote fish @friend`) and sit down next to you, up to four around one pond. The fish bite faster when you're not alone.
- **Aquarium:** when you catch something, **Keep** puts it in your aquarium, a little tank with up to 8 fish swimming around. Drag it anywhere. `!emote tank` opens or puts it away, and 📣 (or `!emote tank show`) shows it to your friends for a bit. Click a fish to see what it is. **Edit** (or `!emote tank edit`) lets you choose what swims in it, from everything you ever caught, also while idle fishing.
- **Hide and seek:** `!emote seek @friend` and your friend's screen lights up with spots to hide. They pick one, and then you look for them on your screen: only the top of their head peeks out from behind a button. Click it to find them! `!emote hide @friend` is the other way around: you choose where to hide, and they look for you. Alone, `!emote seek` lets your own animal hide somewhere random.
- **Emote window:** `!emotes`, or Ctrl-click (or Cmd-click) your own animal, opens a window in the corner with a button for everything it can do. While your mouse is on it, your animal waits next to it, so you can see what it does. Pick friends at the top to do it together. All the windows are pixel art, with their own little font.
- **One at a time:** if your animal is still busy with an emote, the next one waits for its turn (up to 5). `!emote stop` stops it and clears the rest.
- **Dress-up room:** `!dressup` (or the button in the plugin's settings) opens a window with everything about how your animal looks: animal, colour, pattern, clothes, hair, face, skin and hat, with a preview you can turn around and a 🎲 button.
- **Faces:** pick the eyes and the mouth separately in the Face tab, like cat eyes with a smile. 17 kinds of eyes (sparkly, cat, happy ^^, hearts, starry, uwu and more) and 11 mouths, for everyone on two legs except the protogen. Friends need this version to see a mouth you picked, older ones show a white cat instead.
- **Look codes:** in `!dressup` → Codes you get a code like `oneko-xbjaz...` for your look. Send it to a friend and they wear it with `!dressup oneko-xbjaz...` (or paste it in Codes). You can also save up to 30 looks there with a name and put them back on later.
- **Help:** `!oneko` (or `!oneko help`) lists all the commands.
- **Photo booth:** `!emote photo @friend` (or alone, or with up to 7 friends). Smile! You get three polaroids, to save or to put in the chat.
- **Photo album:** the pictures of you go in your album by themselves (up to 150). `!emote album` opens it: flip through it, put stickers on them, write something under them, and share or save them like that. Polaroids you saved before there was an album go in with **Add old photos**. The album is only on your computer.
- **Paper airplane:** `!emote plane` and Discord tips over and becomes the ground, and you fly over it in first person. Around it there are hills, mountains, lakes and trees, with snow in winter. The words on your screen stand up like buildings: fly around them, because every one you hit goes flat and costs you speed. (Only on your own screen, nothing you read is sent to anyone.) Steer with your mouse or the arrow keys. You slowly sink, and every ring you fly through gives you speed, but you also sink a bit faster after each one. Escape stops, and then everything is back where it was. On the desktop app the ground is a picture of your Discord, taken when you take off, because that's a lot smoother than all of the real one (so gifs stand still, and the picture never leaves your computer). If your computer can't keep up, it draws bigger pixels, and if that isn't enough it leaves Discord out and you fly over a field. Friends see your animal throw a paper airplane.
- **Mini golf:** `!emote golf` and the chat you have open becomes a golf course: the messages are the walls and your animal is the ball. Drag back and let go to hit it (or use the arrow keys and Enter). Pictures are extra bouncy, and a message right across the chat gets a gate in it. Short messages slide over the grass, so they're really in the way. 3 holes, at most 8 hits for each, and Escape stops. With `!emote golf @friend` you both play on your own chat, with the holes in about the same places. You see each other's ball, and the fewest hits wins. The course is only a drawing on top of your chat, and nothing in your chat is sent to anyone.
- **Claw machine:** `!emote claw`. For 10 pretend coins you steer the claw and drop it. There are 16 plushies to collect, and one is very rare. Your animal can hug the ones you have (friends see it), and you can sell doubles. Now and then the claw comes up with one of your friends instead. Then you get your coins back, and everyone sees a big claw carry them over to you.
- **Presents:** `!emote wrap @friend`. Buy them a hat from the shop, or give away one of your plushies, something from your fridge or a spare fish, and pick the paper. `!emote presents` (or a click on one under the tree) shows the ones you got. In December they stay closed until the 25th, but you can shake them for a hint. The rest of the year you can open them right away, so they work for birthdays too. Whoever gave it sees when you open it.
- **Drawing on faces:** `!emote draw @friend` while their animal is asleep (napping, or their Discord is minimised). You draw it yourself, pixel by pixel, or take a ready-made mustache. They only find out when they wake up and look in the mirror. `!emote wash` washes it off, and it wears off by itself after half an hour.
- **Airplane race:** `!emote plane @friend`. You both fly over your own Discord, through the same 15 rings, and you see each other's airplane in the air. The fastest one wins. The hills are the same for both of you, and the words stay low, because you both see different ones. Missing a ring costs 2 seconds, and if you touch the ground you bounce and lose speed. (Flying moves a lot, so skip this one if that makes you dizzy.)
- **Cardboard box:** with `!emote box` your animal sits in a box and peeks out, for 5 minutes or as long as you want (`!emote box 30s`, `20m` or `2h`, up to 24 hours). `!emote box off` gets it out sooner. After an emote or a game it goes back in, and friends who come later see it too. Friends can `!emote knock @friend`.
- **Box with friends:** the box has a little hole in the front, so you can see their eyes while they hide. `!emote box @friend` climbs into their box with them (two friends fit, it gets wider), and `!emote box sleep` makes everyone in it take a nap. Again to wake them up.
- **Blanket fort:** `!emote fort` is like the box, but a cozy quilt fort with pillows and blinking fairy lights. Everything else works the same: `fort 20m`, `fort @friend` to crawl in with them, `fort sleep`, `fort off`.
- **Stargazing:** `!emote stargaze` and everyone on your screen sits together looking up at twinkling stars (with a moon at night). When a shooting star goes by they make a wish, and at the end they fall asleep.
- **One scarf for two:** `!emote scarf @friend` wraps your animals up in one long striped scarf for a little walk together.
- **Christmas tree:** `!emote tree` puts up a little tree. There's one for your whole friend group: you, your friends, their friends and so on all have the same one, and people you don't know through any friend have a different one. What someone hangs on it travels from friend to friend whenever two of you are online together. Click it (or `!emote hang`) and your animal brings an ornament and hangs it up. The star comes last. Then it lights up... until someone climbs it and the whole thing falls over. (When your animal comes right up to a full tree, there's a 20% chance it can't help itself. After a fall it leaves the tree alone for 3 minutes.) Whoever did it can choose: clean it up, or leave it for someone else (`!emote leave`). Click the tree (or `!emote clean`) to help, or to do it for them. If nobody does it, everything goes back by itself after 5 minutes. `!emote climb` if you can't wait. When it's full you can still change it: click it, right-click it or type `!emote decorate`, and a window opens where you choose what hangs where, and which lights are on it. Your friends get your changes too (the newest one counts), once they have this version. Drag it to move it, and `!emote tree off` puts it away on your screen.
- **Baking:** `!emote bake @friend` and you bake a surprise together, or pick what: `!emote bake pizza @friend`. There's cake, cookies, pizza, bread, cupcakes and gingerbread. You both click at the right time in every step, and the last one is taking it out of the oven. Do it well and you get a special one, like a cake with three layers or a whole gingerbread house. Miss too often and it's burnt, and you're both covered in flour.
- **Fridge:** the good things you bake go in your fridge, one for each of you. `!emote fridge` shows them: eat one, share it with friends, give it away, or sell it for pretend coins (you pick the price, and your friend has to click Buy). Typing works too: `!emote eat pizza @friend`, `!emote give cake @friend`, `!emote sell cookies 20 @friend`. If your friend says no or doesn't answer, you get it back.
- **New Year's:** `!emote countdown` counts down from 10 with everyone on your screen, and then there are fireworks. On New Year's Eve it starts by itself, right on time for midnight on your clock (you can turn that off in the settings). `!emote fireworks` for only the fireworks.
- **Lunar New Year (from January 2, 2027):** `!emote envelope @friend 20` gives a red envelope with coins in it, and they click it to see how many (without a number it's 8, for luck). `!emote dragon @friend` is a dragon dance: up to 8 of you carry one dragon together. `!emote lanterns` and everyone on your screen lets sky lanterns go and makes a wish. And you can be a goat: 2027 is the Year of the Goat.
- **Tutorial:** the first time you turn the plugin on, a few little cards show how it works. You can skip it, and `!emote tutorial` shows it again.
- **Feedback:** the **Feedback** button in the emote window (or `!emote feedback`) lets you write down an idea or a bug. It opens a GitHub issue with your text filled in, and nothing is posted until you press the button there. Without a GitHub account you can copy it and send it to a friend.
- **Versions:** `!emote versions` shows which version you and your friends have, so you know who to pressure. If a friend has a newer one, the plugin tells you. After an update you see once what's new, and `!emote news` shows it again.
- **Updating:** with the ready-made Windows install, the plugin looks on this GitHub page every few hours and tells you when there's a new version: click **Get it** (or type `!emote update`), then **Restart**, or **Later** if you're busy. It never restarts by itself. In the settings (*updates*) you can also let it get new versions by itself, or never look. With any other install, run the installer again.
- **Coins:** you get pretend coins for fishing (rare fish are worth more), baking and playing games, and everyone starts with 50. `!emote coins` says how many you have. `!emote pay @friend 20` gives some away: they fly over to your friend's animal. They're only for fun, there's no real money anywhere, and nobody can steal them. Idle fishing brings in up to 100 a day.
- **Shop:** `!emote shop` sells new hats, ornaments and eight kinds of lights for the Christmas tree, and decorations for your pond, like a gnome or a family of ducks. The Fishing tab has bobbers, bait that makes fish bite faster and a golden hook that catches more rare ones. Friends see all of it (once they have this version). Everything you could already wear stays free.
- **Picnic:** `!emote picnic @friend`. There's always one sandwich left, and someone always steals it.
- **Blanket:** when two or more animals nap in the bed, they shuffle together under one blanket.
- **Too distracting?** `!hide 1m` hides all animals on your screen for a minute (`30s`, `2h`... work too). `!unhide` (or `!show`) brings them back.
- **Shrink and growth rays:** `!emote shrink @friend` or `!emote grow @friend` makes them tiny or huge for 20 seconds. Without a friend it hits you.
- **Tripping:** when your animal runs right into a friend's, there's a 20% chance that theirs sticks out a paw and slips it. While it's on the floor, they have a 50% chance to run off with what it's wearing. If yours wears something it stole, they take that. (Turn off "touch" in the settings if you don't want this.) After someone fell, nobody can trip them again for a minute, and it's the same for stealing. `!emote trip @friend` does it on purpose, and `!emote trip` alone makes yours fall over.
- **Dizzy:** spin your mouse around in quick circles and your animal gets dizzy, and throws up in the litter box.
- **Litter box:** five snacks in a short time, and... yeah.
- **Bed:** animals nap there when their owner does nothing for 45 seconds or minimizes Discord. Pick another corner, or no bed, in the settings.
- **Touching:** they do something when they bump into each other. Dogs chase any cat that comes near, cats chase mice, foxes chase bunnies, and bears hug everyone.
- **Feelings:** its face goes with what it's doing: angry eyes, tears, heart eyes, x_x and so on. After that it gets its own face back. Dogs, cats and the others on four legs get angry eyebrows and tears.
- **Emotes:** write `!emote dance` in chat. It isn't sent as a message: only friends who see your animal see it do that. There's also `spin`, `jump`, `love`, `laugh`, `cry`, `angry`, `confused`, `shock`, `sparkle`, `nap`, `think`, `idea`, `scratch`, `bonk` and `zoomies`.
- **Emotes together:** `!emote dance @friend` makes your animals run to each other and do it at the same time. You can ping more friends.
- **Emotes for two:** `hug`, `kiss`, `highfive`, `boop`, `pat`, `cuddle`, `waltz`, `leapfrog`, `fight`, `race`, `rps` (rock paper scissors) and `chase`, like `!emote race @friend`. Everyone sees the same winner.
- **Emotes for three:** `!emote pyramid @friend @friend` (they carry you) and `!emote conga @friend @friend` (works with more friends too).
- **Feelings:** your animal reacts to what you write, like `lol`, 😭 or ❤️. You can turn that off.
- **Naps:** minimize Discord and your cat falls asleep on your friends' screens. Two cats resting next to each other get hearts.
- **Settings:** your animal and its colour, how big everyone is on your screen, touching and feelings on or off, names on or off, and whose cats you see: friends in the same chat, friends in any chat (the default for new installs, and both of you need to have it on), or nobody.

The other animals are drawn by [`tools/oneko/draw.py`](tools/oneko/draw.py), starting from oneko's cat, and the ones on two legs by [`people.py`](tools/oneko/people.py). Friends with an older version see them as a white cat.

Cats never block clicks. It hides the normal oneko's cat, so you don't get two.

**What gets shared:** only friends can see your cat, but they can tell that you have Discord open (or, if you pick *the same chat*, that you have that chat open). The plugin sends your user ID, your mouse position inside the Discord window, your animal and its colour, your emotes, which version you have, and one scrambled code per friend (or per friend in the chat) to the TypingVerbs server, which keeps it in memory for 10 seconds (70 while your cat sleeps) and never saves it. The Christmas tree is passed on to friends of friends too, but only what hangs on it, not who hung it. Set *multiplayer* to *Nobody* to send nothing.

Windows, this plugin only:

```powershell
$env:PLUGINS="multiOneko"; irm https://raw.githubusercontent.com/ArhamAkhtarAlam/typing-indicator/main/install.ps1 | iex
```

## Bonus plugin: BongoCord

[Bongo Cat](https://store.steampowered.com/app/3419430/Bongo_Cat/) (the Steam game) in Discord 🥁. A bongo cat sits on your chat box and bonks along. Friends with this plugin who have the same chat open, or are in your Bongo Cat lobby, sit next to it.

| | |
|---|---|
| `!taps` | posts your lifetime taps |
| `!taps top` | posts a leaderboard of you and your friends in that chat |
| `!bongopet @friend` | pats their cat **in the game** |
| `!bongogift @friend` | opens their chest for them **in the game**. Costs you taps, the same price as the button in the game |
| `!bongogift @friend item` or `emote` | picks which of their two chests. Without it, it's whichever is ready, item chest first |
| `!bongopet me`, `!bongogift me` | pats your own cat, or opens your own chest for the normal price. No lobby needed |
| `!bongochat` | links this Discord chat: what you say in the lobby chat in the game is also posted here, as you. Send it again to stop. In a group chat it also posts one message telling the others how to join, and everyone who sends it gets their own lobby messages posted |
| `!bongofix` | closes Bongo Cat, puts the mod in and opens it again |
| `!bongosay hi` | sends "hi" here, and your cat says it in the game |

Your friends' lifetime taps are also on their profiles.

**The game mod** makes the cat bonk for every tap in the game, and makes `!bongopet` and `!bongogift` work. In the plugin's settings, click **Add to Bongo Cat** or send `!bongofix`. Bongo Cat closes and opens again by itself. To pet or gift a friend, both of you need the mod and have to be in the same lobby. Without the mod, your cat bonks when you type in Discord, and your tap count updates every few minutes.

- It adds one file (`BongoCordMod.dll`, [source](bongoCord/mod/BongoCordMod.cs)) and one entry in each of two lists in the game's folder. **Remove from Bongo Cat** undoes it, and so does *Verify integrity of game files* in Steam.
- A game update, or the update button inside the game, can remove the mod. Send `!bongofix`.
- It's not made by the Bongo Cat developers. It can't add taps or items, it only presses buttons the game already has.

**What gets shared:** your user ID, how often your cat bonked (never which keys), scrambled codes that only you and one friend can match, and your lifetime taps. Only the taps are saved on the TypingVerbs server, and anyone who knows your user ID can look them up there. Turn off *shareTaps* to delete them. Lobby chat only goes to the Discord chat you linked with `!bongochat`, and only your own messages. `!taps top` asks the server about your friends in that chat.

Windows, this plugin only:

```powershell
$env:PLUGINS="bongoCord"; irm https://raw.githubusercontent.com/ArhamAkhtarAlam/typing-indicator/main/install.ps1 | iex
```

## Bonus plugin: ValorantDND

Turns on **Do Not Disturb** only while VALORANT is running, then puts your old status back when you close it. Other games don't trigger it. (Vencord's built-in AutoDNDWhilePlaying fires for *every* game.)

To install only this one, on Windows (PowerShell):

```powershell
$env:PLUGINS="valorantDnd"; irm https://raw.githubusercontent.com/ArhamAkhtarAlam/typing-indicator/main/install.ps1 | iex
```

macOS / Linux:

```bash
curl -fsSL https://raw.githubusercontent.com/ArhamAkhtarAlam/typing-indicator/main/install.sh | PLUGINS=valorantDnd bash
```

Then turn on **ValorantDND** in Settings → Vencord → Plugins, and turn off **AutoDNDWhilePlaying** if it's on. In its settings you can add more games (comma-separated, e.g. `VALORANT, Counter-Strike 2`) or pick Idle/Invisible instead of DND. If you change your status by hand mid-game, it leaves your choice alone. Discord has to detect the game, so check that VALORANT appears under Settings → Registered Games.

## Keeping it working after Discord updates (Windows)

Discord updates remove Vencord. If [Python 3](https://www.python.org/downloads/) is installed (tick "Add python.exe to PATH"), the Windows installer also sets up `tools/discord_plugins.py`:

* It checks every day at 6pm and a couple of minutes after you log in, and pops up a message if Discord updated or a plugin stopped working.
* It puts a **Fix Discord** button on your desktop. Double-clicking it updates Vencord and your plugins, rebuilds, puts Vencord back into Discord and restarts it.
* If an update breaks the build or one of the plugins you use, it goes back to the last versions that worked.
* Plugins you switch on later are remembered automatically.

If you didn't have Python when you installed, install it and run the installer again. To skip this part, set `$env:SKIP_AUTOFIX="1"`.

Other commands (`py "$env:LOCALAPPDATA\discord-plugins\discord_plugins.py" <command>`): `status`, `check`, `fix`, `save`, `remove` (stop the daily check).

## How it works

* The plugin hooks Discord's typing indicator, using the same patch as Vencord's built-in TypingTweaks. When someone starts typing, it asks the server for their verb (batched, cached for 5 minutes) and redraws the text.
* Requests go through the plugin's `native.ts`, which runs on Discord's Node side, so Discord's Content Security Policy doesn't block them.
* **Account claims:** the first time you set a verb, the server gives your client a secret token (kept in the plugin settings). After that, only that token can change your verb. It's first-come-first-served, so if you reinstall and lose the token, ask the server owner to reset you.
* Verbs are 1–32 letters, numbers, spaces and `'-!?~.`.

## Running your own server

`server/typing_verbs_server.py` uses only the Python 3 standard library. It stores verbs in SQLite.

```bash
python3 server/typing_verbs_server.py --port 8787
```

See `server/typing-verbs.service` for running it as a systemd user service. To expose it, put any HTTPS reverse proxy in front, e.g. Tailscale Funnel:

```bash
sudo tailscale funnel --bg --https=443 --set-path=/typing-verbs http://127.0.0.1:8787
```

Then point the plugin's **Server URL** at it.

Admin commands:

```bash
python3 typing_verbs_server.py --list              # who has which verb
python3 typing_verbs_server.py --reset <userId>    # free up someone's account
```

API: `GET /v1/verbs?ids=1,2,3` → `{"verbs": {...}}`, `POST /v1/verb {userId, verb, token?}`, `GET /v1/blue?ids=1,2,3` → `{"blue": [...]}` (BlueStatus), `POST /v1/blue {userId, blue, token?}`, `GET /health`. Updating the server from an older version keeps everyone's verbs (it adds the blue column by itself).
