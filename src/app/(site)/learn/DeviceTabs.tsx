"use client";

import { useEffect, useState } from "react";
import { SiteIcon } from "@/components/site/icons";

export type Device = "web" | "app";
const KEY = "huda-learn-device";

/** The Web / Mobile app choice on the Learn pages, remembered in this browser. */
export function useDevice(): [Device, (d: Device) => void] {
  const [device, setDevice] = useState<Device>("web");
  useEffect(() => {
    try {
      if (localStorage.getItem(KEY) === "app") setDevice("app");
    } catch {
      /* storage blocked */
    }
  }, []);
  const pick = (d: Device) => {
    setDevice(d);
    try {
      localStorage.setItem(KEY, d);
    } catch {
      /* storage blocked */
    }
  };
  return [device, pick];
}

export function DeviceTabs({
  device,
  onPick,
  label,
  webTab,
  appTab,
  icons = false,
}: {
  device: Device;
  onPick: (d: Device) => void;
  label: string;
  webTab: string;
  appTab: string;
  icons?: boolean;
}) {
  const tab = (d: Device, text: string, icon: "computer" | "phone") => {
    const on = device === d;
    return (
      <button
        type="button"
        role="tab"
        aria-selected={on}
        onClick={() => onPick(d)}
        className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-0 px-5 py-2.5 text-[14px] ${on ? "bg-primary-700 font-semibold text-white" : "bg-transparent font-medium text-primary-700"}`}
      >
        {icons && <SiteIcon name={icon} size={16} />}
        {text}
      </button>
    );
  };
  return (
    <div role="tablist" aria-label={label} className="box-border inline-flex max-w-full rounded-full border border-[#d6ebe0] bg-white p-1">
      {tab("web", webTab, "computer")}
      {tab("app", appTab, "phone")}
    </div>
  );
}
