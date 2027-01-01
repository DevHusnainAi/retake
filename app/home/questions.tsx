import { Icon } from "@/app/icons";
import css from "./questions.module.css";
import { Scene } from "./scene";
import scene from "./scene.module.css";

const QUESTIONS = [
  ["Do people need an account to watch?", "No. Anyone with the link can watch, react and comment. They only type a name."],
  ["Who can see my video?", "Only people with the link. Search engines are asked not to list it, and you can turn a link off."],
  ["Where does my recording go?", "It stays in your browser until you press “Get the link”. Then it is uploaded, so others can watch it."],
  ["What do I need to record?", "Chrome or Edge on a computer. There is nothing to install. Watching works on phones too."],
  ["How long can a video be?", "Up to five minutes."],
];

export const Questions = () => (
  <Scene time="noon" className={css.questions} id="questions" aria-labelledby="asked">
    <h2 className={scene.title} id="asked">
      Before you ask.
    </h2>
    <div className={css.answers}>
      {QUESTIONS.map(([question, answer]) => (
        <details key={question}>
          <summary>
            {question}
            <Icon name="open" className="size-4" />
          </summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  </Scene>
);
