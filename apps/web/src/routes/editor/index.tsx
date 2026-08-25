import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/editor/')({
  component: EditorPage,
})

function EditorPage() {
  return <div>Editor</div>
}
