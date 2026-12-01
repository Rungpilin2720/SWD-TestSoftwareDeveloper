import { useDeferredValue, useMemo, useState } from 'react'
import Editor from '@monaco-editor/react'
import { Check, CircleAlert, CircleCheck, Copy, Download } from 'lucide-react'

import { Button } from '#/components/ui/button'
import { NativeSelect } from '#/components/ui/native-select'
import { Skeleton } from '#/components/ui/skeleton'

import { formatIssuePath } from '../lib/format-issues'
import { OUTPUT_FORMATS, serialize } from '../lib/serialize'
import type { OutputFormat } from '../lib/serialize'
import { flagKey, toDocument } from '../lib/to-output'
import type { EditorValues } from '../lib/types'
import { editorSchema } from '../schema/flag-schema'
import type { FlagForm } from '../hooks/use-flag-form'
import { useIsDark } from '../hooks/use-is-dark'

interface PreviewBodyProps {
  values: EditorValues
}

function PreviewBody({ values }: PreviewBodyProps) {
  const isDark = useIsDark()
  const [copied, setCopied] = useState(false)
  const [format, setFormat] = useState<OutputFormat>('yaml')

  const { text, issues, fileName } = useMemo(() => {
    const result = editorSchema.safeParse(values)
    const baseName =
      values.flags.length === 1 ? flagKey(values.flags[0]) : 'flags'
    return {
      text: serialize(toDocument(values), format),
      fileName: `${baseName}.${format}`,
      issues: result.success
        ? []
        : result.error.issues.map((issue) => ({
            where: formatIssuePath(issue.path),
            message: issue.message,
          })),
    }
  }, [values, format])

  // Monaco is the heavy part: let React finish the inputs first.
  const deferredText = useDeferredValue(text)
  const valid = issues.length === 0

  async function copy() {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }

  function download() {
    const url = URL.createObjectURL(
      new Blob([text], {
        type: format === 'json' ? 'application/json' : 'text/yaml',
      }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2">
          <h3 className="font-mono text-sm font-semibold">{fileName}</h3>
          {valid ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <CircleCheck className="size-3.5" /> Valid
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
              <CircleAlert className="size-3.5" /> {issues.length}{' '}
              {issues.length === 1 ? 'issue' : 'issues'}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-24">
            <NativeSelect
              aria-label="Output format"
              value={format}
              onChange={(e) => setFormat(e.target.value as OutputFormat)}
              className="h-7"
            >
              {OUTPUT_FORMATS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </NativeSelect>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={copy}>
            {copied ? <Check /> : <Copy />} {copied ? 'Copied' : 'Copy'}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={download}>
            <Download /> Download
          </Button>
        </div>
      </div>

      <div className="h-[420px]" data-testid="json-preview">
        <Editor
          language={format}
          value={deferredText}
          theme={isDark ? 'vs-dark' : 'light'}
          loading={<Skeleton className="m-4 h-[380px]" />}
          options={{
            readOnly: true,
            domReadOnly: true,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            fontSize: 13,
            lineNumbers: 'off',
            folding: true,
            renderLineHighlight: 'none',
            padding: { top: 12, bottom: 12 },
            automaticLayout: true,
          }}
        />
      </div>

      {!valid && (
        <div
          className="max-h-48 overflow-auto border-t border-border bg-destructive/5 px-4 py-3"
          role="status"
          aria-label="Validation issues"
        >
          <p className="mb-1.5 text-xs font-semibold text-destructive">
            Fix these to make the flags valid:
          </p>
          <ul className="flex flex-col gap-1 text-sm">
            {issues.map((issue, index) => (
              <li key={index} className="flex gap-1.5">
                <CircleAlert className="mt-0.5 size-3.5 shrink-0 text-destructive" />
                <span>
                  <span className="font-medium">{issue.where}:</span>{' '}
                  <span className="text-muted-foreground">{issue.message}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

/**
 * Real-time preview: `form.Subscribe` re-renders only this subtree when any
 * value changes, the rest of the editor is not involved.
 */
export function JsonPreview({ form }: { form: FlagForm }) {
  return (
    <form.Subscribe selector={(state) => state.values}>
      {(values) => <PreviewBody values={values} />}
    </form.Subscribe>
  )
}
