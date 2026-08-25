import { createFileRoute } from '@tanstack/react-router'
import { Button } from '@product-show/ui/components/ui/button'
import { getSession } from '../lib/auth'

export const Route = createFileRoute('/')({
  loader: () => getSession(),
  component: Home,
})

function Home() {
  const session = Route.useLoaderData()

  return (
    <div className="p-8">
      <h1 className="text-4xl font-bold">Welcome to Product Show</h1>
      <p className="mt-4 text-lg">
        Edit <code>src/routes/index.tsx</code> to get started.
      </p>
      {session ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Signed in as user {session.userId}
        </p>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">Not signed in</p>
      )}
      <Button className="mt-6">Get started</Button>
    </div>
  )
}
