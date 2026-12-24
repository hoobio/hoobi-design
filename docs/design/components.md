# Components

## Components

Button (`size="icon"` is the icon-only square: 28px with no side padding, 44px under `pointer: coarse`, with an `aria-label`), ConfirmButton (arm-then-confirm, built on Button), Menu (anchored flyout; `Menu.Item` /
`Menu.Label` / `Menu.Divider`, and `Menu.Sub` for a nested submenu: a cascading panel beside its
row with a fine pointer, flipped and clamped at the viewport edge, and drill-down in place under a
back row on `(pointer: coarse), (max-width: 40rem)`; one open path per menu, so Escape closes one
level and a leaf closes the whole menu; an icon-less row reserves the icon gutter when another row of its menu has an icon, and `gutter={false}` on `Menu.Item` or `Menu.Sub` drops it, set on every row of a group in which no row has an icon; `disabled` on `Menu.Item` mutes the row with a not-allowed cursor and no hover fill, and `description` adds a second line of smaller muted text under the label, aligned with it), Badge (tone + optional dot + tooltip, covers status dots; `color`
swaps the tone for an arbitrary hex - the coloured-chip primitive; the chip is `inline-flex`, 20px tall (`sm` 18px) and `align-middle`, so it sits level with its neighbours in any row. `onClick` renders a `<button type="button">` and `href` an `<a>` with the same box, a hover fill and the global focus ring; a Badge is never wrapped in a hand-written `<button>` or `<a>`, which `check.mjs` rejects. A row of badges, a progress bar and other inline neighbours is laid out with `flex flex-wrap items-center gap-2`, not `items-baseline`), Card
(optional scoped mirage; `actions` is one `items-center` row, at least 28px tall (the `sm` Button height), aligned to the title's first line, so Badges, interactive Badges and `sm` icon Buttons share a centre line beside a title of any length and are passed straight in, with no wrapper), CodeBlock (bring-your-own-engine: consumers install highlight.js and pass
`html`; the stylesheet maps standard hljs token classes onto the theme tokens, so any grammar
renders in Ayu Mirage), Modal (`size="full"` is the viewport less a 12px side and 16px top and bottom margin at a fixed height, and the whole viewport with no radius below `sm`; `flush` drops the body padding and body scroll and makes the body a flex column, so one child such as a live view fills it; the close button is a 44px square under `pointer: coarse`), Tabs (controlled), Table (sortable columns, controlled sort), Breadcrumbs,
Timeline (`Timeline.Item`), DescriptionList,
Section (`panel` for a settings-shaped surface), Shell (the one page chrome; `bar={false}` for a full-height pane, a `Shell.Item` with `children` is an accordion of icon-less sub-items, open while it is active and toggled by a click, Enter or Space on the row (`aria-expanded` on the row; a row with no `href`/`to` is a button), growing on `grid-template-rows` and opacity over 250ms decelerate while its chevron turns on the standard curve, with `meta` then the chevron as separate trailing slots 8px apart; sub-items take `meta`, a caption `detail` line and a `tooltip`, and `Shell.MenuItem` /
`MenuLabel` / `MenuDivider` are Menu's rows for the user flyout; below md on touch, a rightward swipe starting anywhere opens the overlay pane (not on an input or a horizontally scrollable element; the system back gesture owns the screen edge, so the edge is not the trigger), the pane follows the finger, and release past 40% of its width or with a flick of 0.5px/ms or more opens it, otherwise it snaps back; a swipe left on the open pane or its scrim closes it the same way; the direction is decided after 10px of movement, so vertical scrolling is untouched; `prefers-reduced-motion` skips the settle animation; `swipeToOpen={false}` turns it off; with no `title` and no `subtitle` the title blocks are not rendered and the pane collapse trigger sits at the start of the pane header), Progress, ProgressRing (SVG ring, `value` 0-100, `size` 20px by default, optional centre `label`, `aria-label` names the progressbar; without `tone` the stroke is accent below 70, warn from 70 and danger from 90; the dash transition is off under `prefers-reduced-motion`), Spinner, Alert, Input,
CommandPalette (a flush Modal that fades in, with a hidden-label search field and an always-open listbox of fixed height; the caller filters and ranks `items`, each with `value`, `label`, `description`, `leading`, `trailing` and `group`, a heading drawn above each run of one group; Up, Down, Home and End move the highlight and wrap, Enter calls `onSelect`, it does not close itself), Textarea (Input, multiline: `field-sizing: content`, one row at rest, grows to 160px then scrolls, no resize; takes `label`, `info`, `error`, `aside`, `hideLabel` and every textarea attribute), Select (a native select), ColumnSelect (a single choice whose options show three aligned columns with no header: a label, a detail that takes the remaining width and truncates, and a right-aligned tabular trailing value; a select-only combobox with focus kept on the trigger, `aria-activedescendant`, Up/Down/Home/End, Enter or Space to pick, Escape to close, type-ahead on the label; the list is a `grid` with `subgrid` rows raised into the top layer through `flyout.ts`, at least as wide as the trigger; options are 44px tall on a coarse pointer; the closed trigger is Select's 32px chip and shows the selected label and detail; `detailSize="caption"` draws the detail at caption size in the trigger and the rows, for a detail that is secondary to the label), Combobox (a searchable choice: a text field with `role="combobox"` that filters as the person types, by the consumer's `filter(option, query)` or by default on the label ignoring case, with an optional controlled `query`; `filter` also runs when the query is empty, so an external filter in the `filters` slot narrows the list with nothing typed; options have a leading slot, a string label (an optional `labelNode` is drawn in the row in its place; the field text, aria and default filter use the string), a description and a trailing slot, and disabled options are mute and skipped by Up/Down/Home/End; Enter picks, Escape closes, focus stays in the field with `aria-activedescendant`; single by default (`value` a string, picking closes; `clearable` adds a clear button in the field while a value is set, which calls `onChange('')` and returns focus to the field; `autoFocus` focuses the field on mount, and inside a `FormDialog` it marks the field with `data-autofocus` so the dialog focuses it on open in place of its first field, because React's `autoFocus` runs on mount while the dialog is still closed and `showModal()` would then move focus to the close button), or `multiple` (`value` an array, picking toggles and keeps the flyout open, selected rows show a check, the field shows the selected labels and an accent count Badge); the flyout is raised into the top layer through `flyout.ts`, flips above the field when there is no room below, is at least as wide as the field and 18rem and at most the viewport less 2rem, and holds the optional `filters` slot, the listbox (capped at 21rem, about seven 48px rows, scrolling inside), the `empty` state and the `footer` slot on `bg-surface`; a long list mounts 50 rows and 50 more as it nears the bottom of its scroll, stretched to reach the active row, with `aria-setsize` and `aria-posinset` on each option; rows are 44px tall on a coarse pointer; ColumnSelect's `stepOption` and `edgeOption` are shared), Banner (the headline, body and chips share one wrapping row with `actions`: text left, actions right and vertically centred, and the actions wrap below the text, still right-aligned, when the row is too narrow), Checkbox, Switch (the master on/off; role="switch", where Checkbox is a value in a set),
SegmentedControl (2 to 4 labelled options at 32px, native radios in a radiogroup, the selected
segment filled with no accent), RadioCards (a fieldset with a visible legend and a native radio per
option drawn as a card with a title and a description; selection is a fill and a check; `detail`
holds further controls and renders under the card only while it is selected; `disabledReason` is
the card's tooltip), Delta (a Badge for a signed change: `+` success, `−` danger, `±` neutral at
zero, `invert` for lower-is-better),
Toast (one `Toaster` mounted at the root plus a module-level `toast()` - no context, because
the caller is usually a poll or a socket, not a component; `placement="top"` pins the stack under the top bar and drops toasts in from above, for an app whose pages keep a composer on the bottom edge),
Notice (state news that outranks a toast: centred, mirage-backed, up until the state changes; the title and the children share one wrapping row, so a short message is one line),
Rating, ChipInput (chips + an inline query + suggestions Tab takes), Stat (the Card variant for one
number; StatStrip slices a row of them into one surface), BarList (label / toned track / tabular readout, not a chart library),
ColorPicker (WinUI's anatomy: a hue and saturation ring, a value slider, a preview and a hex box,
with an optional nearest-swatch name from a palette you pass),
Slider, Tooltip (any HTML element with `data-tip`, `tipAnchor` included: listeners on the document show the text in one `.tip-layer` box raised into the top layer with `popover="manual"`, so no scrolling or clipping ancestor, flyout or modal can cut it off, and it stacks above an open Popover, Menu or Modal; placed off the anchor's rect, clamped inside the viewport with an 8px margin, flipping below the anchor when there is no room above, and hidden on scroll, Escape, window blur and anchor removal; a `Tooltip` around a focusable child (an enabled button, input, link or tabindex element) adds no Tab stop of its own, so the child's keyboard focus shows the tip and the child gets the `aria-describedby`, while a non-focusable child keeps the wrapper's Tab stop; a page without the library's JS falls back to the CSS `::after` tip), RichTooltip (the same idea with nodes in it: a
title and a few lines, following the pointer), Popover (an anchored panel under a trigger of the
consumer's choosing - Menu without the rows), MultiSelect (a Popover of Checkbox rows with a count Badge and Clear; an option with `children` is a group: a parent Checkbox, checked or indeterminate from its enabled children, selects or clears them, one level, and the parent's value is never in `value`), ActionDialog, Steps (chevrons wide, a stacked
list narrow), SectionNav, UnsavedBar (`sections` or a free `message`), the list-row primitive -
SettingRow / SettingGroup / SettingList (one surface level: rows on `bg-surface`, a 1px seam of
`bg-bg` between, a group title is text and never a box; slots `leading`, `label`, `meta`,
`description`, `control`, `children`; `highlight` swaps the row's fill for the accent tint when a
link calls it out) - LogViewer (level chips with counts, substring or /regex/
search, a pinned context, Follow; the level set is the consumer's), TimeAxis (events on a shared
time window, one lane per row - a cron schedule, a set of firings - not a chart library),
FlowCanvas (a node graph for a workflow builder: HTML nodes over an SVG edge layer, orthogonal
edges routed round every node with rounded corners only at a turn, siblings sharing one trunk,
ports at a fixed offset from the node top so nodes at one y line up, drags snapped to the 8px grid
and pulled level with a wired port within 12px; positions, edges and selection are the
consumer's), RepeatList (one row of controls per item of a list the consumer owns, a remove at
the end of each row and an add under the last; cells are sized sm, md or lg and wrap onto a second
line in a narrow container; optional column labels drawn once at the cells' widths), Markdown
(GFM-style chat content built as React nodes, never HTML: paragraphs, headings, strong, em, strikethrough, inline code, fenced code with a copy button (touch-sized, in a header row above the code), nested lists, blockquotes, tables, rules, `[text](url)` links and bare or `<url>` autolinks; links open in a new tab with `rel="noopener noreferrer"` and only http, https and mailto destinations are linked, any other scheme renders the link text alone; raw tags stay literal text; `inline` for a label; `size="caption"` for a dense transcript sets text-caption and scales headings to body and caption, tables to caption and code blocks to caption-small, while the default inherits the parent size; `collapseCode={n}` folds a fenced block longer than n lines to one "n lines of lang" row that opens the full block, off by default), ShowMore (content clipped to a fading 128px preview with an animated Show more / Show less; uncontrolled with `defaultOpen` and `onOpenChange`; the caller decides what is long enough to wrap), and the
settings field set - FieldLabel
(the one label row: the `(i)` and the right-hand slot), SecretField, DurationInput, CronInput
(with `cronRuns`, a zero-dependency five-field matcher, and `describeCron`, the plain-English
caption for the common shapes, null for the rest) and CopyField - plus `cx`,
`mirageImage` and `markFavicon`.

Mirage comes in six strengths: `.mirage-layer` behind a whole app, `.mirage-scoped` as a card's
own fill (or `Card mirage="..."`), `.mirage-edge` as a masked strip at a list row's left edge -
for rows/lists where a full-bleed mirage per row would be too busy - `.mirage-hero` as a band
behind a page head, `.mirage-flyout` as a floating panel's fill, and `.mirage-chip` as a coloured
chip's fill (or `Badge color="#..."`).

`.mirage-flyout` and `.mirage-chip` are the two strengths applied **by default** - the chip one
whenever `Badge` is given a `color`, opted out of with `mirage={false}`. The flyout one covers only
transient light-dismiss
popups: `Menu`, `Popover` (so `MultiSelect` and `ColorPicker` inherit it), `ChipInput`'s
suggestions, Shell's group dropdown and railed user flyout, `Toast`, and tooltips (`[data-tip]` and
`RichTooltip`, matching the Wowhead item tooltips consumers float over the same tables). Apart from
tooltips, that is WinUI's own rule -
"Acrylic is used only for transient, light-dismiss surfaces such as flyouts and context menus"
([signature experiences: materials](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/materials)).
Modal surfaces are excluded because WinUI signals those with smoke, not acrylic. WinUI's own ToolTip
is a solid brush; the house tooltip departs from it so it reads the same as a Wowhead tip. A toast floats over whatever the page
is showing, so it takes the acrylic as its fill and its tone rides on top as a `/20` wash plus the
leading dot. That wash lightens the fill, so a toned toast's description drops the dim caption
colour for `text-text` and clears 4.5:1; the default tone keeps the dim one. A tone tint alone was its whole surface until then, which left it 85% transparent and
a dense table read straight through the words.

`.mirage-flyout` and `.mirage-chip` are also the two strengths that do **not** read
`--mirage-image`. The flyout is the backdrop sample plus a `bg`-leaning tint and nothing else,
because fixed artwork has no relation to what the panel is covering and would tint every flyout the
same regardless of content. The tint is `color-mix(in srgb, var(--color-bg) 72%, transparent)` over
`backdrop-filter: blur(24px) saturate(1.4)`; 72% is the lowest that keeps a danger-toned menu row
above 4.5:1 over a dense table of bright class-coloured text. The chip draws its own hue instead:
two washes mixed from `--chip-color` over the flat 16% tint, with no blur - a 20px chip has nothing
to blur, and the washes are sized past the chip so no gradient edge lands inside it. The other four
strengths sit on an opaque page, where the artwork is the point, and keep using `--mirage-image` as
they always have.

Modal, and so `ActionDialog` and `FormDialog` which render through it, take **smoke** instead:
`--color-smoke` at 60% on the `<dialog>` backdrop. Acrylic says a surface is floating over the page
and will dismiss itself; smoke says the page is blocked. Fluent's own value is
`SmokeFillColorDefault` `#4D000000` - translucent black at 30%, the same in Light and Dark because
smoke is [not a mode-aware material](https://fluent2.microsoft.design/material) ([WinUI theme
resources](https://raw.githubusercontent.com/microsoft/microsoft-ui-xaml/main/controls/dev/CommonStyles/Common_themeresources_any.xaml)).
That 30% is calibrated for a light page, where it halves the page's luminance; over `#181c26` a
black veil cannot reach that dim at any alpha, because pure black only takes the page from a 1.19:1
to a 1.36:1 reading against `surface-raised`. So the alpha is doubled to Fluent's, which lands at
1.42:1 and, more to the point, pulls the bright accent text behind the dialog back towards the page
fill. The ink is `color-mix(in srgb, var(--color-bg) 25%, #000)` rather than pure black, so the
scrim is the same cool near-black the palette is built from. No blur: blur is acrylic's signal.

Every strength tints at part opacity, so mirage assumes an **opaque page background beneath it**.
A box floating over a canvas, photo or video has none, and the content underneath reads through it:
the result looks transparent rather than filled. Mirage tuning does not fix this; the surface is
the wrong target for it. Such a surface needs its own opaque fill; mirage then goes on a child
element, if used at all.
`.mirage-scoped` also sets `position: relative` and `overflow: hidden`, which beat a consumer's
`absolute` or `overflow-y-auto` on the same element and can leave an overflowing panel silently
unscrollable - placement and scrolling belong on wrappers.
`.mirage-scoped` is tunable per host through `--mirage-wash` (default 75%, the `surface-raised`
share of the tint), `--mirage-blur` (32px), `--mirage-saturate` (1.4) and `--mirage-scale` (1.2);
a thin host such as an 8px bar sets a lower wash and a smaller blur to keep the artwork's hue.

`Divider` is the house hairline as a component: 1px of page background, and it **bleeds to the
surface's edges by default** by cancelling whatever padding the container published as `--pad`
(a Card sets it), so nothing has to be told a magic inset. `padded` opts out. A consumer writing
`border-t border-bg` by hand is a Divider that has not been reached for yet.

`Card` takes `padded={false}` for a sliced card: the body runs flush to the edges so content that
bleeds its own hairlines (DescriptionList, a full-width list) can actually reach them. `wrapActions`
gives the title a 16rem floor: when the actions leave it less, they drop to their own wrapping row
under the title, start-aligned, so a phone or a card with many badges never squeezes the title to a
word per line. Off, the header is unchanged. `Shell`
injects a `markFavicon` tab icon - the InitialMark's hue and initial - when the document declares
no icon of its own.

`Table` is a real `<table>` from `@2xl` (container query) up and a stack of row cards below, one
markup path. Columns are data (`id`, `header`, `cell`, optional `sortValue`); the sort is
**controlled** (`sort` + `onSortChange`, so the consumer keeps it in the URL) and applied by the
table itself, which lets the consumer keep its rows in stored order. Undefined sort values sink to
the bottom in either direction. `primary` names the row's title column, `rowAction` the trailing
control. Added when mendarr's release picker needed sortable columns.

`expansion` (`{ expanded, render }`, controlled like `sort`) renders `render(row)` under each row whose key is in `expanded`: a full-width row wide, the end of the row's card stacked, never counted in the progressive width. The toggle is the consumer's own control in a cell. Added for the Steward Sims leaderboard's per-spec builds.

`headerAccessory` on a column renders in the header cell after the header and its sort button, never inside the button, so an info control there is not a button nested in a button. Wide only. Added for the Steward Sims leaderboard's info tooltips.

Cells are vertically centred, so a one-line cell reads against the middle of a row a taller
neighbour has stretched. `valign` on a column and `rowValign` on the table are the two escapes,
`rowValign` ahead of a column where both are set, and `top` is for a cell whose content hangs from
the top of the row.

Columns also give way progressively rather than running off the right edge: a `compact` column
switches to its narrow rendering first, then the lowest `priority` columns drop one at a time
behind a "+N" menu that names them, and the stack of row cards is the last resort, reached only
when the primary column plus the must-show band (`priority >= 100`) no longer fits. A column
declaring `priority` or `compact` turns this on: those cells stop wrapping, so the columns have a
natural width to measure against the wrapper, the primary column truncates rather than letting the
table scroll, and the cards are reached by that measurement instead of the `@2xl` query. The
measurement reads the table at `min-content` width, so the hide and stack decision uses unstretched
widths and counts the row action under the "+N" header once; the primary column keeps 320px in
that sum. Once every shown column fits, the browser's auto table layout shares the spare width
across the columns in proportion to their content, and the primary column (a
`minmax(0,max-content)` track around its cell) is the one that truncates when the room is tight. A consumer
that passes neither prop keeps exactly the behaviour it had, container query included.

Skeleton is deliberately absent. Toggle was considered and dropped: Checkbox covers the value case;
Switch covers the acting setting.

**A component is added only when a consumer needs one.** No speculative components, no props
added "for later".

**And a component is a primitive with slots, never a product concept.** A scheduled task, an
upstream connection, a wizard step are compositions of SettingRow + Badge + ActionButton in the
consumer, shown here as Recipes; ConnectionCard and TaskRow were both taken back out for wearing
mendarr's words (`Test`, `Run now`, `health`). If a consumer pattern needs something the primitives
cannot express, the fix is a slot on the primitive, not a new component named after the screen.

### API-enforced rules

- **Control state is shown on the control**, not in a paragraph beside it: a badge, a lock,
  an icon, a tone. An explanation lives on the `(i)` in `FieldLabel`'s `info`, on hover and
  keyboard focus. The line under a field is reserved for a validation
  `error` and for a live readout the value demands (CronInput's next runs). `Input.hint` is
  **@deprecated - use `info`**; no new component takes a `hint`/`helper`/`description` prop.
- **Anything destructive, irrecoverable, or with a byproduct confirms through `ActionDialog`**,
  which states the consequence before the second click. `ConfirmButton` is **@deprecated** for
  that job and stays only for trivial, reversible actions. A component that _causes_ such an
  action (SecretField's clear/regenerate/rotate) fires the callback bare and holds no arm state -
  the consumer owns the dialog, because only the consumer knows the byproduct.
- **Wording overrides are for translation, never for helper copy.** `SecretField` takes a
  `labels` object and nothing else; there is no slot for a sentence.
- **Async buttons use `ActionButton`.** A plain `Button` with an async `onClick` is not used.
  A button that starts work reports it: busy, then success or failure, with the error shown
  on its tooltip. `Button` takes `busy` for the cases the consumer already tracks.
- **Unrequested updates use `toast()`. A pressed button's result stays on the button.** A
  background outcome nobody clicked for - an auto-correction, a finished job, an arrived
  webhook - is `toast()`. The result of a press belongs on the control that was pressed,
  `ActionButton`. A toast does not repeat a result the button already shows.
- **Every tooltip is `Tooltip`.** A native `title=` on a DOM element is the browser's own box: late, unstyled, absent on touch. `check.mjs` fails the build on one in the library; consumers wrap the element in `Tooltip` (a relative time, a badge, a truncated value) instead.
- **The (i) is never a tab stop.** `InfoTip` is a `role="img"` span with `tabIndex={-1}`,
  hover-only; its words reach assistive tech through a hidden span the control names in
  `aria-describedby`, wired for you by every field in the library. Tab from one field moves
  focus to the next field, not to an explanation.

`ActionDialog` is yes-or-no; `FormDialog` is the one with fields, and its submit is gated on
the browser's own `checkValidity()`. Neither **ever closes itself** - the consumer flips
`open` once the work succeeded. `onAction`/`onSubmit` may return a promise, which the dialog
runs: busy while pending, the rejection's message in a danger line, still open.
`tone="danger"` is only for discarding something irrecoverable.

**The button names the action.** `actionLabel` and `submitLabel` are REQUIRED and say what
happens: "Rotate", "Regenerate", "Clear", "Set password", not "Confirm". The component is
named `ActionDialog`, not `ConfirmDialog`, for the same reason.
