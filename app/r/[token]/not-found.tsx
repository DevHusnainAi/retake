import Link from "next/link";
import { Header, Message } from "@/app/header";

/** The same for unknown links and links that were turned off, on purpose. */
export default function LinkNotFound() {
  return (
    <>
      <Header />
      <main className="col middle">
        <Message
          title="This link does not open a report"
          action={
            <Link href="/" className="btn btn-secondary">
              What is Retake?
            </Link>
          }
        >
          Check that you have the whole link, or ask the person who sent it for a new one.
        </Message>
      </main>
    </>
  );
}
