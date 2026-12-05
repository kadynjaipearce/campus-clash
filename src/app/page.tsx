import { PathologyDemo } from "./pathology-demo";

export default function Home() {
  return (
    <main className="grid flex-1 place-items-center px-6 py-12">
      <div className="w-full max-w-4xl">
        <h1 className="campus-title">Campus Clash</h1>
        <p className="campus-tagline mt-6 w-fit">Humans in the loop</p>
        <PathologyDemo />
      </div>
    </main>
  );
}
