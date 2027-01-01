import { useRef } from "react";
import { Icon } from "@/app/icons";
import { Menu, ROW } from "@/app/menu";
import css from "./devices.module.css";
import type { MediaInput } from "./use-media-input";

/** Which camera or microphone. Only there when they have more than one. */
export function Devices({ label, input: { devices, device, choose } }: { label: string; input: MediaInput }) {
  const menu = useRef<HTMLDivElement>(null);
  if (devices.length < 2) return null;
  return (
    <div className={css.devices}>
      <Menu ref={menu} id={label} label={`${label}: ${device?.label ?? "choose one"}`} button={css.open} picture={<Icon name="open" className="size-4" />}>
        {devices.map((one) => (
          <button
            key={one.deviceId}
            type="button"
            aria-current={one === device || undefined}
            className={ROW}
            onClick={() => {
              menu.current?.hidePopover();
              if (one !== device) choose(one.deviceId);
            }}
          >
            {/* Chrome adds the number of the maker: "(046d:0825)". */}
            <span className="truncate">{one.label.replace(/ \([\da-f]{4}:[\da-f]{4}\)$/, "")}</span>
            {one === device && <Icon name="check" className="ml-auto" />}
          </button>
        ))}
      </Menu>
    </div>
  );
}
