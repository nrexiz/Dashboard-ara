## Adding the bot

1. Click **Invite bot** at the top of the page.
2. Pick a server. You need the **Manage Server** permission there.
3. Approve the permissions it asks for. The bot uses them for moderation, role management, and sending messages, so do not trim them if you want every feature to work.
4. Make sure the bot's role sits above the roles it will manage (mute, temprole, level rewards). Discord does not let a bot manage a role positioned higher than its own.

## First setup

Run `/setup` in any channel. The panel holds five basic settings:

- **Prefix**: the start of text-based commands. Default `!`.
- **Language**: Indonesian or English for all bot text in this server.
- **Moderator role**: who may use moderation commands.
- **Mute role**: the role the `mute` command applies.
- **Ban purge**: how many days of a member's messages are deleted on a ban, up to 7 (Discord's limit).

Access to `/setup` follows Setup Permission. It defaults to Administrator, and the Server Owner is always allowed.

## Running commands

There are two ways, with the same result.

- **Slash command**: type `/`, pick a command, fill in its options. Example: `/warn user:@Budi reason:spam`.
- **Tag the bot**: mention the bot at the start of a message, then write the command. Example: `@{{botName}} warn @Budi spam`.

`<...>` means required and `[...]` means optional. The [Docs](#/docs) page shows both forms for each command. When a command exists in only one form, the page marks it.

If a command is on cooldown, the bot replies once with the wait time. That message deletes itself when the cooldown ends.

## Setting up moderation

1. Set Moderation Permission in `/setup` so only moderators can use moderation commands.
2. Add logs with `/log setup` (type `action`) so moderation actions are recorded in a channel you choose.
3. Set automatic punishments with `warnpunish`. Example: when a member's warn total reaches exactly 3, mute them for 1 hour. One server can have up to 25 rules.
4. Turn on Automod with `@{{botName}} automod setup`. Pick the modules you need, such as Block Word or Block Discord Link. Add others later with `automod edit <module>`.

## Welcoming new members

- `/welcome setup` sets the welcome message, and `/welcome test` previews the result before you use it.
- Join Gate gives an auto role and can hold back accounts that are too new: kick, quarantine, or log only.
- `/verif setup` configures verification with a button and a math captcha, and `/verif send` posts the panel to a channel.
- These messages can use variables such as the member name and member count. List them with `/variables`.

## Tickets

Set up panels with `/ticket setup`. One server can have several panels with different forms. Staff with the Claim role can claim a ticket, add or remove members, rename, close, reopen, and delete it.

## Leveling and streaks

- **Leveling** stays off until you press Save in its panel for the first time. Once on, members earn XP from chat and voice. You can set role rewards, multipliers, and the level formula. The leaderboard shows the top 10.
- **Streaks** count consecutive days between two members. Set them up with `/streak setup`. Access to this panel defaults to Administrator.

## Other commonly used features

- `/v2 add` builds Components V2 messages in a builder with a live preview.
- `/sticky` keeps one message at the bottom of a channel.
- `/ar` creates autoresponders, and `/rr` creates reaction role panels.
- `/giveaway create` starts a giveaway. Its join button keeps working after a bot restart.
- Join a temporary voice hub channel to get a private room.

## When something goes wrong

- Slash commands do not appear: check the `applications.commands` scope and Integrations permissions. See the [FAQ](#/docs/faq) too.
- The bot cannot manage a role: move the bot's role higher in the server's role list.
- A command errors: run `@{{botName}} errors`, then press **Report This Error** so the developers receive the details.
- Anything else: open the [Contact](#/contact) page.
