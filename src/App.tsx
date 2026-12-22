import { lazy, Suspense } from "react";
import { Brand } from "./components/bits";
import { Link, useRoute } from "./lib/route";
import { Board } from "./pages/Board";
import { Home } from "./pages/Home";
import { RecordSheet } from "./pages/Record";
import { Rule } from "./pages/Rule";
import { Worker } from "./pages/Worker";

// The studio brings the Hedra SDK with it, which a worker's phone never needs.
const Studio = lazy(() => import("./pages/Studio"));

export function App() {
  const route = useRoute();
  switch (route.page) {
    case "home":
      return <Home />;
    case "rule":
      return <Rule />;
    case "studio":
      return <Suspense fallback={<Waiting />}><Studio /></Suspense>;
    case "board":
      return <Board talkId={route.talkId} supervisorKey={route.key} />;
    case "record":
      return <RecordSheet talkId={route.talkId} supervisorKey={route.key} />;
    case "worker":
      return <Worker key={route.code} code={route.code} />;
    default:
      return (
        <main className="plain-page">
          <Brand />
          <h1>There's nothing at this address</h1>
          <p>Check the link, or <Link href="/">start from the beginning</Link>.</p>
        </main>
      );
  }
}

export function Waiting() {
  return <div className="waiting" role="status" aria-label="Loading"><span /><span /><span /></div>;
}
