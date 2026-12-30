import Link from "next/link";
import { Header, Message } from "./header";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="col middle">
        <Message
          title="There is no page here"
          action={
            <Link href="/" className="btn btn-primary">
              Go to the home page
            </Link>
          }
        >
          Check the address for a typo.
        </Message>
      </main>
    </>
  );
}
