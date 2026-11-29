'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { SelectError, SelectList, SelectOption, SelectTrigger, SelectValue, SelectWrap } from "@/styles/styledSelect";
import { libText } from "@/libs/libText";

export type SelectItem = { value: string; label: string; disabled?: boolean; lang?: string };

type Props = {
	options: SelectItem[];
	// Controlled with value + onChange, or uncontrolled with defaultValue.
	value?: string;
	defaultValue?: string;
	onChange?: (value: string) => void;
	// Shown (muted, not in the list) while the value matches no option.
	placeholder?: string;
	// With a name, the value is submitted with the form; required blocks
	// submitting with an empty value and shows the browser's message.
	name?: string;
	required?: boolean;
	disabled?: boolean;
	id?: string;
	className?: string;
	style?: CSSProperties;
	"aria-label"?: string;
};

type Position = { left: number; top?: number; bottom?: number; minWidth: number; maxHeight: number };

const GAP = 4;
const MARGIN = 8;
const MAX_HEIGHT = 320;
const TYPEAHEAD_MS = 600;

// React 18 warns about layout effects during SSR; the list only opens in the browser.
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

// The proxy input only exists for form validation. Its browser bubble is
// not reliable (Chrome shows none when it has to scroll, and the page
// scrolls smoothly), so a failed submit shows our own message under the
// trigger and moves the focus to the trigger instead.
const proxyStyle: CSSProperties = {
	position: "absolute",
	left: 0,
	bottom: 0,
	width: "100%",
	height: 1,
	padding: 0,
	border: 0,
	opacity: 0,
	pointerEvents: "none",
};

// Select replaces the native <select>: a button that opens a listbox
// (the ARIA select-only combobox pattern). Focus stays on the button and
// the active option is announced through aria-activedescendant. The list
// is portalled to <body> with fixed positioning, so scrolling tables and
// popovers do not clip it, and it opens upwards when there is no room.
export function Select({
	options, value, defaultValue = "", onChange, placeholder, name, required, disabled, id, className, style,
	"aria-label": ariaLabel,
}: Props) {
	const [inner, setInner] = useState(defaultValue);
	const current = value ?? inner;
	const [open, setOpen] = useState(false);
	const [active, setActive] = useState(-1);
	const [pos, setPos] = useState<Position | null>(null);
	// Set when a submit failed on this field; cleared once a value is picked.
	const [invalid, setInvalid] = useState(false);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const listRef = useRef<HTMLUListElement>(null);
	const typed = useRef({ text: "", at: 0 });
	const listId = useId();

	const selected = options.findIndex(o => o.value === current);
	// Like a native select, an unknown value shows the first option
	// unless there is a placeholder.
	const shown = selected >= 0 ? selected : placeholder === undefined && options.length ? 0 : -1;
	const enabled = (i: number) => i >= 0 && i < options.length && !options[i].disabled;
	const showInvalid = invalid && required && selected < 0;

	const step = (from: number, dir: 1 | -1) => {
		for (let i = from + dir; i >= 0 && i < options.length; i += dir) if (enabled(i)) return i;
		return from;
	};
	const firstEnabled = () => step(-1, 1);
	const lastEnabled = () => step(options.length, -1);

	const show = (index?: number) => {
		if (disabled) return;
		setActive(index ?? (enabled(shown) ? shown : firstEnabled()));
		setOpen(true);
		triggerRef.current?.focus();
	};
	const close = () => {
		setOpen(false);
		setPos(null);
	};
	const choose = (i: number) => {
		if (!enabled(i)) return;
		close();
		triggerRef.current?.focus();
		const next = options[i].value;
		if (next === current) return;
		if (value === undefined) setInner(next);
		onChange?.(next);
	};

	// Type-ahead: letters typed quickly form a prefix; repeating one
	// letter cycles through the options starting with it.
	const match = (key: string, from: number) => {
		const now = Date.now();
		const t = typed.current;
		t.text = now - t.at > TYPEAHEAD_MS ? key : t.text + key;
		t.at = now;
		const q = t.text.toLowerCase();
		const cycle = q.split("").every(c => c === q[0]);
		const prefix = cycle ? q[0] : q;
		const start = cycle || from < 0 ? from + 1 : from;
		for (let n = 0; n < options.length; n++) {
			const i = (start + n + options.length) % options.length;
			if (enabled(i) && options[i].label.toLowerCase().startsWith(prefix)) return i;
		}
		return -1;
	};

	const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
		if (disabled || e.nativeEvent.isComposing) return;
		const k = e.key;
		const printable = k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;
		if (!open) {
			if (k === "ArrowDown" || k === "ArrowUp" || k === "Enter" || k === " ") {
				e.preventDefault();
				show();
			} else if (k === "Home" || k === "End") {
				e.preventDefault();
				show(k === "Home" ? firstEnabled() : lastEnabled());
			} else if (printable) {
				const i = match(k, shown);
				if (i >= 0) {
					e.preventDefault();
					show(i);
				}
			}
			return;
		}
		const typing = Date.now() - typed.current.at < TYPEAHEAD_MS && typed.current.text !== "";
		switch (k) {
			case "ArrowDown": e.preventDefault(); setActive(a => step(a, 1)); return;
			case "ArrowUp": e.preventDefault(); setActive(a => step(a, -1)); return;
			case "Home": e.preventDefault(); setActive(firstEnabled()); return;
			case "End": e.preventDefault(); setActive(lastEnabled()); return;
			case "PageDown": e.preventDefault(); setActive(a => { let i = a; for (let n = 0; n < 10; n++) i = step(i, 1); return i; }); return;
			case "PageUp": e.preventDefault(); setActive(a => { let i = a; for (let n = 0; n < 10; n++) i = step(i, -1); return i; }); return;
			case "Enter": e.preventDefault(); choose(active); return;
			case "Escape":
				// Keeps an enclosing panel or dialog open.
				e.preventDefault();
				e.stopPropagation();
				close();
				return;
			case "Tab": close(); return;
		}
		if (k === " " && !typing) {
			e.preventDefault();
			choose(active);
		} else if (printable) {
			e.preventDefault();
			const i = match(k, active);
			if (i >= 0) setActive(i);
		}
	};

	const place = useCallback(() => {
		const trigger = triggerRef.current;
		const list = listRef.current;
		if (!trigger || !list) return;
		const r = trigger.getBoundingClientRect();
		const vh = window.innerHeight;
		const vw = document.documentElement.clientWidth;
		const below = vh - r.bottom - GAP - MARGIN;
		const above = r.top - GAP - MARGIN;
		const wanted = Math.min(list.scrollHeight, MAX_HEIGHT);
		const up = below < wanted && above > below;
		const maxHeight = Math.max(120, Math.min(MAX_HEIGHT, up ? above : below));
		const width = Math.max(r.width, list.offsetWidth);
		const left = Math.max(MARGIN, Math.min(r.left, vw - MARGIN - width));
		setPos(up
			? { left, bottom: vh - r.top + GAP, minWidth: r.width, maxHeight }
			: { left, top: r.bottom + GAP, minWidth: r.width, maxHeight });
	}, []);

	// Measured before paint, then kept in place while the page scrolls.
	useBrowserLayoutEffect(() => {
		if (open) place();
	}, [open, place]);

	useEffect(() => {
		if (!open) return;
		const outside = (e: PointerEvent) => {
			const target = e.target as Node;
			if (!triggerRef.current?.contains(target) && !listRef.current?.contains(target)) close();
		};
		document.addEventListener("pointerdown", outside);
		window.addEventListener("scroll", place, true);
		window.addEventListener("resize", place);
		return () => {
			document.removeEventListener("pointerdown", outside);
			window.removeEventListener("scroll", place, true);
			window.removeEventListener("resize", place);
		};
	}, [open, place]);

	// Keeps the active option visible inside the list (not scrollIntoView,
	// which could also scroll the page).
	useEffect(() => {
		const list = listRef.current;
		const el = list?.children[active] as HTMLElement | undefined;
		if (!list || !el || !pos) return;
		if (el.offsetTop < list.scrollTop) list.scrollTop = el.offsetTop - 4;
		else if (el.offsetTop + el.offsetHeight > list.scrollTop + list.clientHeight) {
			list.scrollTop = el.offsetTop + el.offsetHeight - list.clientHeight + 4;
		}
	}, [active, pos]);

	const optionId = (i: number) => `${listId}-${i}`;

	return (
		<SelectWrap>
			<SelectTrigger
				ref={triggerRef}
				type="button"
				id={id}
				role="combobox"
				aria-haspopup="listbox"
				aria-expanded={open}
				aria-controls={open ? listId : undefined}
				aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
				aria-label={ariaLabel}
				aria-required={required || undefined}
				aria-invalid={showInvalid || undefined}
				aria-describedby={showInvalid ? `${listId}-error` : undefined}
				disabled={disabled}
				className={className ? `itnyang-select ${className}` : "itnyang-select"}
				style={style}
				onClick={() => (open ? close() : show())}
				onKeyDown={onKeyDown}
				// Space activates a button on keyup: already handled on keydown.
				onKeyUp={e => e.key === " " && e.preventDefault()}
				onBlur={close}
			>
				<SelectValue>
					{shown < 0 && <span data-placeholder="">{placeholder}</span>}
					{options.map((o, i) => (
						<span key={o.value} lang={o.lang} aria-hidden={i === shown ? undefined : true}>{o.label}</span>
					))}
				</SelectValue>
				<ChevronDown size={16} strokeWidth={2.2} aria-hidden />
			</SelectTrigger>
			{required ? (
				<input
					tabIndex={-1}
					aria-hidden
					required
					name={name}
					value={selected >= 0 ? current : ""}
					onChange={() => {}}
					onInvalid={() => setInvalid(true)}
					// Only a failed submit focuses it (it is out of the tab order).
					onFocus={() => {
						triggerRef.current?.focus({ preventScroll: true });
						triggerRef.current?.scrollIntoView({ block: "center" });
					}}
					style={proxyStyle}
				/>
			) : (
				name && <input type="hidden" name={name} value={current} />
			)}
			{showInvalid && <SelectError id={`${listId}-error`}>{libText("chooseOption")}</SelectError>}
			{open && createPortal(
				<SelectList
					ref={listRef}
					id={listId}
					role="listbox"
					aria-label={ariaLabel}
					style={pos
						? { left: pos.left, top: pos.top, bottom: pos.bottom, minWidth: pos.minWidth, maxHeight: pos.maxHeight }
						: { left: 0, top: 0, visibility: "hidden" }}
					// Keeps focus (and the keyboard) on the trigger.
					onMouseDown={e => e.preventDefault()}
				>
					{options.map((o, i) => (
						<SelectOption
							key={o.value}
							id={optionId(i)}
							role="option"
							lang={o.lang}
							aria-selected={i === selected}
							aria-disabled={o.disabled || undefined}
							data-active={i === active ? "" : undefined}
							onMouseMove={() => enabled(i) && i !== active && setActive(i)}
							onClick={() => choose(i)}
						>
							{o.label}
							<Check size={16} aria-hidden style={{ visibility: i === selected ? "visible" : "hidden" }} />
						</SelectOption>
					))}
				</SelectList>,
				document.body,
			)}
		</SelectWrap>
	);
}
