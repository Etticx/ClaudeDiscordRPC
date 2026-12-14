# ClaudeDiscordRPC

Shows your Claude Code session on Discord: model, prompt count, tokens and a timer. Windows only.
The project folder appears as a short code, not its real name.

An unofficial hobby project, not affiliated with Anthropic or Discord.

## Setup follow

You need Node.js and the Discord desktop app.

1. Clone this repo and run `npm install`.
2. Add your own artwork to the folder: `claude.gif` (1080x1080, the tray icon is cropped from its centre) and `claude.ico`.
3. Optional: put your own Discord application ID and a public image link in `config.json`.
4. Build the launcher with the command at the top of `launcher.cs`.
5. Add these hooks to `~/.claude/settings.json`, with the path to your clone:

```json
{
  "hooks": {
    "SessionStart": [{ "hooks": [{ "type": "command", "command": "node \"C:/path/to/ClaudeDiscordRPC/hook.js\" start", "timeout": 5 }] }],
    "UserPromptSubmit": [{ "hooks": [{ "type": "command", "command": "node \"C:/path/to/ClaudeDiscordRPC/hook.js\" working", "timeout": 5 }] }],
    "Stop": [{ "hooks": [{ "type": "command", "command": "node \"C:/path/to/ClaudeDiscordRPC/hook.js\" idle", "timeout": 5 }] }]
  }
}
```

6. Run `Claude Status.exe`. Closing the window keeps it in the tray. Right-click the tray icon and choose Quit to stop it.

The last session stays on Discord until you quit the app.

## Privacy

The hook reads your Claude Code transcript on your own PC to get the model and token count. Prompts are not saved or sent.
Discord gets the folder code, model, prompt count, token count and start time.
Folder codes are keyed with `secret.txt`, made on first use. Keep it private: without it nobody can check a guessed path against your code.

## Tests

`npm test`

## Credits

The default Discord application ID and image link come from [claude-rpc](https://github.com/rar-file/claude-rpc).
