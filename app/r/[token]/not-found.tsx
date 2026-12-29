import { Header, Message } from "@/app/header";

/** The same for unknown links and links that were turned off, on purpose. */
export default function LinkNotFound() {
  return (
    <div className="mx-auto max-w-3xl px-5 pb-16">
      <Header />
      <main className="pt-2">
        <Message title="This link does not open a report">
          Check that you have the whole link, or ask the person who sent it for a new one.
        </Message>
      </main>
    </div>
  );
}
