import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/studio/')({
  component: StudioPage,
})

function StudioPage() {
  return <div>Studio</div>
}
