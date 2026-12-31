"use client";

import { useEffect, useState } from "react";

async function copyText(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        // Browsers built into apps can refuse the Clipboard API, so fall back
        // to copying from a hidden field.
    }

    const field = document.createElement("textarea");
    field.value = text;
    field.readOnly = true;
    // 16px stops iOS zooming in when the field takes focus.
    field.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
    document.body.appendChild(field);
    field.focus({ preventScroll: true });
    field.setSelectionRange(0, text.length);
    let copied = false;
    try {
        copied = document.execCommand("copy");
    } catch {
        // The caller handles a failed copy.
    }
    field.remove();
    return copied;
}

/**
 * Makes the copy buttons in an article work. The buttons are part of the
 * article HTML (see withCopyButtons in the blog page), so this only listens
 * for clicks and announces the result to screen readers.
 */
export default function CopyPrompts() {
    const [status, setStatus] = useState("");

    useEffect(() => {
        const timers = new Map<HTMLButtonElement, number>();

        async function onClick(event: MouseEvent) {
            const button = (event.target as Element).closest<HTMLButtonElement>(
                ".prompt__copy"
            );
            const code = button?.closest(".prompt")?.querySelector("code");
            if (!button || !code) return;

            const copied = await copyText(code.textContent ?? "");
            button.focus({ preventScroll: true });
            if (!copied) {
                // Leave the prompt selected so one more tap copies it.
                window.getSelection()?.selectAllChildren(code);
            }

            const message = copied ? "Copied" : "Selected";
            button.textContent = message;
            setStatus(copied ? "Prompt copied" : "Prompt selected, ready to copy");

            window.clearTimeout(timers.get(button));
            timers.set(
                button,
                window.setTimeout(() => {
                    button.textContent = "Copy prompt";
                    setStatus("");
                }, 2000)
            );
        }

        document.addEventListener("click", onClick);
        return () => {
            document.removeEventListener("click", onClick);
            timers.forEach((timer) => window.clearTimeout(timer));
        };
    }, []);

    return (
        <span role="status" className="sr-only">
            {status}
        </span>
    );
}
