type LaunchAgent = {
  label: string
  command: readonly string[]
  directory: string
  path: string
  logPath: string
  hour: number
  minute: number
}

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' }

const text = (value: string) =>
  `<string>${value.replace(/[&<>]/g, (character) => ESCAPES[character] ?? character)}</string>`

export const launchAgentPlist = (agent: LaunchAgent) => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  ${text(agent.label)}
  <key>ProgramArguments</key>
  <array>
    ${agent.command.map(text).join('\n    ')}
  </array>
  <key>WorkingDirectory</key>
  ${text(agent.directory)}
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key>
    ${text(agent.path)}
  </dict>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Hour</key>
    <integer>${agent.hour}</integer>
    <key>Minute</key>
    <integer>${agent.minute}</integer>
  </dict>
  <key>StandardOutPath</key>
  ${text(agent.logPath)}
  <key>StandardErrorPath</key>
  ${text(agent.logPath)}
  <key>Nice</key>
  <integer>10</integer>
</dict>
</plist>
`
