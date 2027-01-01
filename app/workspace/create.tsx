import { AccountButton } from "@/app/account-button";
import { Frame, Sheet, Top } from "@/app/account-pages/frame";
import { NameForm } from "./name-form";

export const Create = ({ email, name }: { email: string; name?: string }) => (
  <Frame actions={<AccountButton user={{ email }} name={name} />}>
    <Top title="Create a workspace" about="A shared list of videos for your team. Next, you invite people with a link." />
    <Sheet>
      <NameForm yourName={name} />
    </Sheet>
  </Frame>
);
