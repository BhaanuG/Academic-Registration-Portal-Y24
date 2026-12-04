import { Children, Fragment, isValidElement, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

const GAP = 4;
const MAX_HEIGHT = 280;

/** The <option>s in `children`, however they are nested. */
function readOptions(children) {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement(child)) return []; // `condition && <option>` can leave an empty string
    if (child.type === Fragment) return readOptions(child.props.children);
    const { value, children: label, disabled } = child.props;
    return [{ value: String(value ?? ""), label: Children.toArray(label).join(""), disabled: Boolean(disabled) }];
  });
}

/**
 * A dropdown in the portal's own design. Used exactly like <select>: <option> children, `value`,
 * and an `onChange` that reads `event.target.value`. Works with the keyboard and screen readers.
 */
export default function Select({ value, onChange, children, className = "", disabled, required, icon = true, ...rest }) {
  const options = useMemo(() => readOptions(children), [children]);
  const current = options.findIndex((option) => option.value === String(value ?? ""));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [place, setPlace] = useState(null);
  const button = useRef(null);
  const list = useRef(null);
  const typed = useRef({ text: "", at: 0 });
  const id = useId();

  const show = () => {
    if (disabled) return;
    setActive(Math.max(current, 0));
    setOpen(true);
  };

  const choose = (index) => {
    const option = options[index];
    if (!option || option.disabled) return;
    setOpen(false);
    if (index !== current) onChange({ target: { value: option.value } });
  };

  useLayoutEffect(() => {
    if (!open) return;
    const box = button.current.getBoundingClientRect();
    const below = window.innerHeight - box.bottom - GAP * 2;
    const above = box.top - GAP * 2;
    const upwards = below < Math.min(MAX_HEIGHT, options.length * 40) && above > below;
    const width = Math.min(Math.max(box.width, 160), window.innerWidth - 16);
    // Very large screens scale the pages up; the list lives outside them and has to match.
    const zoom = button.current.currentCSSZoom || 1;
    const px = (value) => value / zoom;
    setPlace({
      zoom,
      left: px(Math.max(8, Math.min(box.left, window.innerWidth - width - 8))),
      minWidth: px(width),
      maxWidth: px(window.innerWidth - 16),
      ...(upwards ? { bottom: px(window.innerHeight - box.top + GAP) } : { top: px(box.bottom + GAP) }),
      maxHeight: Math.min(MAX_HEIGHT, px(upwards ? above : below)),
    });
  }, [open, options.length]);

  // Keep a list that grew wider than its button on the screen.
  useLayoutEffect(() => {
    const box = list.current?.getBoundingClientRect();
    if (box && box.right > window.innerWidth - 8) setPlace((p) => ({ ...p, left: Math.max(8, window.innerWidth - 8 - box.width) / p.zoom }));
  }, [place?.minWidth, open]);

  useEffect(() => {
    if (!open) return;
    const outside = (event) => {
      if (!button.current?.contains(event.target) && !list.current?.contains(event.target)) setOpen(false);
    };
    const close = () => setOpen(false);
    const start = button.current.getBoundingClientRect();
    const scrolled = () => {
      const now = button.current?.getBoundingClientRect();
      if (!now || Math.abs(now.top - start.top) + Math.abs(now.left - start.left) > 2) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("scroll", scrolled, true); // the list would stay behind if its button moved
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("scroll", scrolled, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  useEffect(() => {
    const box = list.current;
    const item = box?.children[active];
    if (!open || !item) return;
    // Not scrollIntoView: that can scroll the page as well, which closes the list.
    if (item.offsetTop < box.scrollTop) box.scrollTop = item.offsetTop;
    else if (item.offsetTop + item.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = item.offsetTop + item.offsetHeight - box.clientHeight;
  }, [open, active, place]);

  const move = (from, step) => {
    for (let i = from; i >= 0 && i < options.length; i += step) if (!options[i].disabled) return setActive(i);
  };

  const onKeyDown = (event) => {
    const { key } = event;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(key)) {
        event.preventDefault();
        show();
      }
      return;
    }
    if (key === "Tab") return setOpen(false);
    if (key === "Escape") {
      event.stopPropagation(); // close the list, not the dialog around it
      setOpen(false);
    } else if (key === "Enter" || key === " ") choose(active);
    else if (key === "ArrowDown") move(active + 1, 1);
    else if (key === "ArrowUp") move(active - 1, -1);
    else if (key === "Home") move(0, 1);
    else if (key === "End") move(options.length - 1, -1);
    else if (key.length === 1) {
      const now = Date.now();
      typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : "") + key.toLowerCase(), at: now };
      const match = options.findIndex((o) => !o.disabled && o.label.toLowerCase().startsWith(typed.current.text));
      if (match >= 0) setActive(match);
    } else return;
    event.preventDefault();
  };

  return (
    <span className="portal-select">
      <button
        {...rest}
        ref={button}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        aria-required={required || undefined}
        className={`portal-select-button ${className}`}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
      >
        <span className="portal-select-value">{options[current]?.label || " "}</span>
        {icon && <ChevronDown size={15} className={`portal-select-arrow ${open ? "open" : ""}`} aria-hidden="true" />}
      </button>
      {required && <input className="portal-select-required" tabIndex={-1} aria-hidden="true" required value={value ?? ""} onChange={() => {}} />}
      {open &&
        place &&
        createPortal(
          <ul ref={list} id={`${id}-list`} role="listbox" className="portal-select-list" style={place}>
            {options.map((option, index) => (
              <li
                key={option.value}
                id={`${id}-${index}`}
                role="option"
                aria-selected={index === current}
                aria-disabled={option.disabled || undefined}
                data-value={option.value}
                className={`portal-select-option ${index === active ? "active" : ""} ${index === current ? "selected" : ""}`}
                onPointerMove={() => !option.disabled && setActive(index)}
                onMouseDown={(event) => event.preventDefault()} // keep the focus on the button
                onClick={(event) => {
                  event.preventDefault(); // inside a <label> this would press the button again
                  choose(index);
                }}
              >
                <span>{option.label}</span>
                {index === current && <Check size={14} aria-hidden="true" />}
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </span>
  );
}
