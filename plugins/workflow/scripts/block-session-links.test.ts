import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const hookPath = join(import.meta.dirname, 'block-session-links.sh')
const workFolder = mkdtempSync(join(tmpdir(), 'block-session-links-'))
const sessionId = 'session_' + '01ExampleExample'
const sessionLink = `https://claude.ai/code/${sessionId}`
const requestedByLine = '_Requested by **someone** · [project thread](https://claude.ai/code/project/chan_x?thread=cmsg_x)_'

const exitStatus = (toolName: string, toolInput: Record<string, string>): number | null =>
  spawnSync('sh', [hookPath], {
    cwd: workFolder,
    input: JSON.stringify({
      session_id: sessionId,
      transcript_path: `/tmp/${sessionId}.jsonl`,
      tool_name: toolName,
      tool_input: toolInput,
      tool_use_id: 'toolu_example',
    }),
  }).status

const bashStatus = (command: string): number | null => exitStatus('Bash', { command })

describe('block-session-links.sh', () => {
  it('blocks a link, a trailer or a "Requested by" line written in the command', () => {
    assert.equal(bashStatus(`gh pr create --title x --body "${requestedByLine}"`), 2)
    assert.equal(bashStatus(`cd app\ngh api repos/o/r/issues -f body='${sessionLink}'`), 2)
    assert.equal(bashStatus(`git -C app commit -m "fix: x\n\nClaude-Session: ${sessionLink}"`), 2)
  })

  it('blocks a body file that carries one, however it is passed', () => {
    writeFileSync(join(workFolder, 'bad.md'), `Closes #1\n\n${requestedByLine}\n`)
    assert.equal(bashStatus('gh pr create --title x --body-file bad.md'), 2)
    assert.equal(bashStatus('gh pr edit 1 --body-file "bad.md"'), 2)
    assert.equal(bashStatus('gh api -X PATCH repos/o/r/pulls/1 -F body=@bad.md --jq .number'), 2)
    assert.equal(bashStatus('gh api -X PATCH repos/o/r/pulls/1 --input bad.md'), 2)
    assert.equal(bashStatus('git commit -F bad.md'), 2)
  })

  it('finds a body file relative to the folder the command moves to', () => {
    mkdirSync(join(workFolder, 'app'), { recursive: true })
    writeFileSync(join(workFolder, 'app', 'nested.md'), `${sessionLink}\n`)
    assert.equal(bashStatus('cd app && gh pr create --title x --body-file nested.md'), 2)
    assert.equal(bashStatus('cd app\ngit commit -F nested.md'), 2)
    assert.equal(bashStatus('git -C app commit -F nested.md'), 2)
  })

  it('blocks a GitHub connector call that carries one', () => {
    assert.equal(exitStatus('mcp__github__create_pull_request', { body: sessionLink }), 2)
  })

  it('lets clean writes through, though the payload names the session', () => {
    writeFileSync(join(workFolder, 'good.md'), 'Closes #1\n\nThe change requested by the owner.\n')
    assert.equal(bashStatus('gh pr create --title x --body-file good.md'), 0)
    assert.equal(bashStatus('git commit -m "feat: list claude.ai/code sessions"'), 0)
    assert.equal(exitStatus('mcp__github__create_pull_request', { body: 'Closes #1' }), 0)
  })

  it('leaves commands that publish nothing alone', () => {
    assert.equal(bashStatus(`grep -rn "${sessionLink}" .`), 0)
  })
})
