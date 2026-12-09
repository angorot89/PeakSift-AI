"use client";

import {
  BarChart3,
  CalendarClock,
  ChevronDown,
  ChevronsUpDown,
  FolderOpen,
  FolderPlus,
  Home,
  LogOut,
  Menu as MenuIcon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Smartphone,
  Plus,
  Sparkles,
  Upload,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { CommandMenu } from "@/components/app/command-menu";
import { RenderBar } from "@/components/app/render-bar";
import { ShellSearchContext, useIsMac } from "@/components/app/shell-search";
import { CopilotPanel } from "@/components/app/copilot/copilot-panel";
import { CopilotProvider, useCopilot } from "@/components/app/copilot/copilot-provider";
import { useAuth } from "@/components/auth/auth-provider";
import { useMessages } from "@/components/i18n/i18n-provider";
import { LogoMark } from "@/components/logo";
import { Dialog } from "@/components/ui/dialog";
import { buttonClasses } from "@/components/ui/button-styles";
import { IconButton } from "@/components/ui/icon-button";
import { Menu } from "@/components/ui/menu";
import { isCommandShortcut } from "@/lib/command-menu";
import { activeGlobal, GLOBAL_NAV, NAV_GROUPS, projectLocation, SETTINGS_NAV, type GlobalKey } from "@/lib/navigation";
import { listProjects, type Project } from "@/lib/projects";
import { useStoredFlag } from "@/lib/use-stored-flag";

const ICONS: Record<GlobalKey, LucideIcon> = {
  home: Home,
  projects: FolderOpen,
  shorts: Smartphone,
  schedule: CalendarClock,
  analytics: BarChart3,
  brand: Palette,
  settings: Settings,
};
const RECENT_PROJECTS = 3;
const COLLAPSE_KEY = "peaksift.sidebar.collapsed";

function NavLink({
  href,
  label,
  icon: Icon,
  active,
  collapsed,
  onNavigate,
  nested = false,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
  nested?: boolean;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      title={collapsed ? label : undefined}
      className={`group flex items-center gap-3 rounded-control transition-[color,background-color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent pointer-coarse:min-h-11 ${
        collapsed ? "justify-center" : ""
      } ${nested ? "min-h-9 px-3 text-small" : "min-h-11 px-3 text-[0.9375rem]"} ${
        active
          ? nested
            ? "bg-surface-2 font-medium text-foreground"
            : "nav-active font-medium text-foreground"
          : "text-muted hover:bg-surface hover:text-foreground"
      }`}
    >
      {nested ? null : (
        <Icon aria-hidden="true" className={`size-5 shrink-0 ${active ? "text-foreground" : "text-subtle group-hover:text-muted"}`} />
      )}
      <span className={collapsed ? "sr-only" : "min-w-0 truncate"}>{label}</span>
    </Link>
  );
}

/** Ask PeakSift: opens the assistant for the page the creator is on. */
function AskButton({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { open, openCopilot } = useCopilot();
  const words = useMessages().shell;
  return (
    <button
      type="button"
      onClick={() => {
        onNavigate?.(); // on phones the navigation sheet closes first
        openCopilot();
      }}
      aria-expanded={open}
      title={collapsed ? words.askPeakSift : undefined}
      className={`group flex min-h-11 items-center gap-3 rounded-control border px-3 text-[0.9375rem] font-medium text-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        collapsed ? "justify-center px-0" : ""
      } ${open ? "border-accent/60 bg-surface-2" : "border-border-strong bg-surface hover:bg-surface-2"}`}
    >
      <Sparkles aria-hidden="true" className="size-5 shrink-0 text-accent-soft" />
      <span className={collapsed ? "sr-only" : "min-w-0 truncate"}>{words.askPeakSift}</span>
    </button>
  );
}

/** The sidebar's first button: every way to start something new, one click away. */
function CreateNew({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const router = useRouter();
  const words = useMessages().shell;
  const go = (href: string) => {
    onNavigate?.();
    router.push(href);
  };
  return (
    <Menu
      label={words.createNew}
      align="start"
      className="w-full"
      triggerClassName={`${buttonClasses("primary", "lg")} w-full ${collapsed ? "px-0" : ""}`}
      trigger={
        <>
          <Plus aria-hidden="true" />
          <span className={collapsed ? "sr-only" : ""}>{words.createNew}</span>
          {collapsed ? null : <ChevronDown aria-hidden="true" className="ms-auto opacity-80" />}
        </>
      }
      items={[
        { label: words.uploadVideo, icon: Upload, onSelect: () => go("/home#start") },
        { label: words.newEmptyProject, icon: FolderPlus, onSelect: () => go("/projects/new") },
        { label: words.createShort, icon: Smartphone, onSelect: () => go("/shorts") },
      ]}
    />
  );
}

/** Everything in the sidebar: brand, the quick action, destinations, recent projects, account. */
function SidebarContent({
  collapsed,
  onToggle,
  onNavigate,
  onSearch,
  projects,
}: {
  collapsed: boolean;
  onToggle?: () => void;
  onNavigate?: () => void;
  onSearch: () => void;
  projects: Project[] | null;
}) {
  const { user, logout } = useAuth();
  const words = useMessages().shell;
  const router = useRouter();
  const pathname = usePathname();
  const active = activeGlobal(pathname);
  const current = projectLocation(pathname)?.projectId ?? null;
  const [loggingOut, setLoggingOut] = useState(false);
  // The project being worked on stays listed even when it is not among the most recent.
  const recent = (projects ?? []).slice(0, RECENT_PROJECTS);
  const open = current ? (projects ?? []).find((p) => p.id === current) : undefined;
  const listed = open && !recent.some((p) => p.id === open.id) ? [open, ...recent.slice(0, RECENT_PROJECTS - 1)] : recent;

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
    router.replace("/login"); // RequireAuth also redirects; this keeps it deterministic
  }

  const name = user ? user.email.split("@")[0] : "";

  return (
    <div className="flex h-full flex-col gap-5">
      <div className={`flex items-center gap-2 ${collapsed ? "flex-col" : "justify-between"}`}>
        <Link
          href="/home"
          onClick={onNavigate}
          className="flex min-h-11 items-center gap-2.5 rounded-control px-1 font-display text-lg font-extrabold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <LogoMark className="size-8" />
          <span className={collapsed ? "sr-only" : "whitespace-nowrap"}>PeakSift</span>
        </Link>
        {onToggle ? (
          <IconButton aria-label={collapsed ? words.expandSidebar : words.collapseSidebar} aria-expanded={!collapsed} onClick={onToggle} size="sm">
            {collapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
          </IconButton>
        ) : null}
      </div>

      <CreateNew collapsed={collapsed} onNavigate={onNavigate} />

      <nav aria-label={words.mainNav} className="flex flex-col gap-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.key ?? "top"} className="flex flex-col gap-0.5">
            {group.key && !collapsed ? (
              <p className="px-3 pb-1 text-caption font-semibold text-subtle">{words.groups[group.key]}</p>
            ) : null}
            {group.keys.map((key) => {
              const item = GLOBAL_NAV.find((entry) => entry.key === key)!;
              return (
                <div key={key} className="flex flex-col gap-0.5">
                  <NavLink
                    href={item.href}
                    label={words.nav[key]}
                    icon={ICONS[key]}
                    active={active === key && !(key === "projects" && current)}
                    collapsed={collapsed}
                    onNavigate={onNavigate}
                  />
                  {key === "projects" && !collapsed && listed.length > 0 ? (
                    <ul aria-label={words.recentProjects} className="ms-5 flex flex-col gap-0.5 border-s border-border ps-1">
                      {listed.map((project) => (
                        <li key={project.id}>
                          <NavLink
                            href={`/projects/${project.id}`}
                            label={project.name}
                            icon={FolderOpen}
                            active={project.id === current}
                            collapsed={false}
                            onNavigate={onNavigate}
                            nested
                          />
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-3">
        {onSearch ? (
          // Phones: the navigation sheet keeps a way into search (the top bar has one too).
          <button
            type="button"
            onClick={onSearch}
            aria-haspopup="dialog"
            className="flex min-h-11 items-center gap-3 rounded-control px-3 text-[0.9375rem] text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:hidden"
          >
            <Search aria-hidden="true" className="size-5 shrink-0 text-subtle" />
            {words.search}
          </button>
        ) : null}
        <NavLink
          href={SETTINGS_NAV.href}
          label={words.nav.settings}
          icon={Settings}
          active={active === "settings"}
          collapsed={collapsed}
          onNavigate={onNavigate}
        />
        <AskButton collapsed={collapsed} onNavigate={onNavigate} />
        {user ? (
          <Menu
            label={collapsed ? words.accountOf(user.email) : words.account}
            namedByContent={!collapsed}
            side="above"
            align="start"
            className="w-full"
            triggerClassName={`flex min-h-14 w-full items-center gap-3 rounded-control border border-border bg-surface text-start transition-colors hover:border-border-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              collapsed ? "justify-center px-0" : "px-2.5"
            }`}
            trigger={
              <>
                <span
                  aria-hidden="true"
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-3 text-sm font-semibold text-foreground uppercase"
                >
                  {user.email.charAt(0)}
                </span>
                {collapsed ? null : (
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">{name}</span>
                      {/* The visible lines name the button (a space keeps them apart when read). */}{" "}
                      <span className="block truncate text-caption text-subtle">{user.email}</span>
                      <span className="sr-only">{words.accountMenu}</span>
                    </span>
                    <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0 text-subtle" />
                  </>
                )}
              </>
            }
            items={[
              { label: words.nav.settings, icon: Settings, onSelect: () => { onNavigate?.(); router.push(SETTINGS_NAV.href); } },
              { label: loggingOut ? words.loggingOut : words.logOut, icon: LogOut, onSelect: handleLogout, disabled: loggingOut },
            ]}
          />
        ) : null}
      </div>
    </div>
  );
}

/** The signed-in area: a sidebar on large screens, a top bar and a navigation sheet on phones,
 * and Ask PeakSift (a side panel, or a full-height sheet on phones). */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <CopilotProvider>
      <Shell>{children}</Shell>
      <CopilotPanel />
    </CopilotProvider>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const copilot = useCopilot();
  const words = useMessages().shell;
  // A preference of this browser only; everything works without it.
  const [collapsed, setCollapsed] = useStoredFlag(COLLAPSE_KEY);
  const [drawer, setDrawer] = useState(false);
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [menu, setMenu] = useState(false);
  const [menuReturn, setMenuReturn] = useState<HTMLElement | null>(null);
  const mac = useIsMac();
  const toggle = () => setCollapsed(!collapsed);

  function openMenu() {
    setMenuReturn(document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setDrawer(false); // on phones the navigation sheet makes way
    setMenu(true);
  }

  // Cmd/Ctrl+K opens (or closes) the command menu — not over another dialog, and the editor has
  // no shortcut of its own on K.
  useEffect(() => {
    if (mac === null) return;
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.repeat || !isCommandShortcut(event, mac === true)) return;
      if (menu) {
        event.preventDefault();
        setMenu(false);
      } else if (!document.querySelector("dialog[open]")) {
        event.preventDefault();
        setMenuReturn(document.activeElement instanceof HTMLElement ? document.activeElement : null);
        setMenu(true);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mac, menu]);

  // Recent projects: refreshed on navigation, so a new or renamed project shows up.
  useEffect(() => {
    let cancelled = false;
    listProjects()
      .then((list) => !cancelled && setProjects(list))
      .catch(() => !cancelled && setProjects([]));
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return (
    <ShellSearchContext.Provider value={openMenu}>
    <div className="flex min-h-dvh bg-chrome">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[60] focus:rounded-control focus:bg-foreground focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-background"
      >
        {words.skipToContent}
      </a>
      <aside
        aria-label={words.sidebar}
        className={`sticky top-0 hidden h-dvh shrink-0 overflow-y-auto bg-chrome px-3 py-4 transition-[width] duration-200 [scrollbar-width:none] lg:block ${
          collapsed ? "w-[4.75rem]" : "w-64"
        }`}
      >
        <SidebarContent collapsed={collapsed} onToggle={toggle} onSearch={openMenu} projects={projects} />
      </aside>

      {/* On very wide screens an open Ask PeakSift panel sits beside the page instead of over it. */}
      <div className={`flex min-w-0 flex-1 flex-col transition-[padding] duration-200 lg:py-2 lg:pe-2 ${copilot.open ? "2xl:pe-[28rem]" : ""}`}>
        <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-border bg-chrome px-3 lg:hidden">
          <IconButton aria-label={words.openNavigation} aria-haspopup="dialog" aria-expanded={drawer} onClick={() => setDrawer(true)}>
            <MenuIcon aria-hidden="true" />
          </IconButton>
          <Link href="/home" className="flex min-h-11 items-center gap-2 rounded-md px-1 font-display text-lg font-extrabold tracking-tight">
            <LogoMark className="size-7" />
            PeakSift
          </Link>
          <IconButton aria-label={words.search} aria-haspopup="dialog" onClick={openMenu} className="ms-auto">
            <Search aria-hidden="true" />
          </IconButton>
          <IconButton
            aria-label={words.askPeakSift}
            aria-expanded={copilot.open}
            onClick={() => copilot.openCopilot()}
            className="text-accent-soft"
          >
            <Sparkles aria-hidden="true" />
          </IconButton>
        </header>
        {/* The canvas: every page sits on one rounded surface beside the sidebar. */}
        <div className="flex flex-1 flex-col bg-background lg:rounded-canvas lg:border lg:border-border">
          <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[80rem] flex-1 px-4 py-6 outline-none sm:px-6 lg:px-10 lg:py-9">
            {children}
          </main>
        </div>
      </div>

      <Dialog open={drawer} onClose={() => setDrawer(false)} title={words.navigation} placement="left" hideTitle>
        <SidebarContent collapsed={false} onNavigate={() => setDrawer(false)} onSearch={openMenu} projects={projects} />
      </Dialog>
      <CommandMenu open={menu} onClose={() => setMenu(false)} projects={projects} returnTo={menuReturn} />
      <RenderBar />
    </div>
    </ShellSearchContext.Provider>
  );
}
