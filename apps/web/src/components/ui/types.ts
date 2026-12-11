import type { CSSProperties, ReactNode, Ref, RefObject } from "react";
import type * as React from "react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link" | null;
  size?: "default" | "sm" | "lg" | "icon" | null;
}

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

// action-menu
export interface ActionMenuItem {
  key: string;
  /** Rendered inside the item as-is (icon + label) in both kits. */
  content: ReactNode;
  /** Plain text for typeahead and the accessible name. */
  textValue: string;
  'aria-label'?: string;
  disabled?: boolean;
  /** Legacy: classes of the item button. */
  className?: string;
  /** HeroUI: destructive styling. */
  danger?: boolean;
  'data-testid'?: string;
}

export interface ActionMenuProps {
  open: boolean;
  onClose: () => void;
  onAction: (key: string) => void;
  items: ActionMenuItem[];
  'aria-label': string;
  /** Non-interactive caption above the items (e.g. "Move to"). */
  heading?: ReactNode;
  /** Element the menu is anchored to (the trigger). */
  anchorRef: RefObject<HTMLElement | null>;
  /** Pointer events inside this element (the trigger wrapper) never dismiss. */
  containerRef?: RefObject<HTMLElement | null>;
  /** Attached to the menu panel in both kits, so callers' outside-click
   *  handlers can ignore clicks inside the (HeroUI: portalled) panel. */
  panelRef?: Ref<HTMLDivElement>;
  placement?: 'bottom start' | 'bottom end';
  /** Legacy: classes of the menu container. */
  className?: string;
  /** HeroUI: width/padding of the portalled panel. */
  heroClassName?: string;
}

// checkbox
export interface CheckboxProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  checked?: boolean
  onCheckedChange?: (checked: boolean) => void
}

// modal-frame
export interface ModalFrameProps {
  open: boolean;
  onClose: () => void;
  role?: 'dialog' | 'alertdialog';
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'data-testid'?: string;
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Legacy: classes of the full-screen backdrop wrapper. */
  overlayClassName: string;
  /** Classes of the dialog panel itself (used by both kits). */
  className?: string;
  /** Legacy: which backdrop event dismisses (sites differ). */
  dismissOn?: 'click' | 'mousedown';
  /** False while a blocking action runs: Escape and backdrop do nothing. */
  dismissable?: boolean;
  /** Legacy: element type of the panel. */
  as?: 'div' | 'section';
  children: ReactNode;
}

// popover-panel
export interface PopoverPanelProps {
  open: boolean;
  onClose: () => void;
  /** Element the panel is anchored to (usually the trigger button). */
  anchorRef: RefObject<HTMLElement | null>;
  /** Pointer events inside this element (the trigger wrapper) never dismiss. */
  containerRef?: RefObject<HTMLElement | null>;
  /** Attached to the panel element in both kits — pass it to
   *  useDismissiblePopover as the portal ref so clicks inside don't dismiss. */
  panelRef?: Ref<HTMLDivElement>;
  role: 'dialog' | 'listbox';
  'aria-label': string;
  placement?: 'bottom start' | 'bottom end';
  /** Legacy: classes that position and style the in-flow panel. */
  className?: string;
  style?: CSSProperties;
  /** HeroUI: width/padding of the portalled panel (positioning is automatic). */
  heroClassName?: string;
  'data-testid'?: string;
  /** Legacy: render into document.body (for panels positioned with `fixed`). */
  portal?: boolean;
  children: ReactNode;
}

// select
export interface SelectOption {
  value: string;
  label: string;
  dotColor?: string;
}

export interface SelectProps {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  triggerClassName?: string;
  disabled?: boolean;
  'aria-label'?: string;
  'data-testid'?: string;
  size?: 'sm' | 'default';
  align?: 'left' | 'right';
}

// switch
export interface SwitchProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

