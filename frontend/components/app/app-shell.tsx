"use client";

import {
  BarChart3,
  Calendar,
  ChevronDown,
  Folder,
  FolderOpen,
  FolderPlus,
  Home,
  LogOut,
  Menu as MenuIcon,
  Layers,
  Play,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Scissors,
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
import { ShellSearch, useIsMac } from "@/components/app/shell-search";
import { CopilotPanel } from "@/components/app/copilot/copilot-panel";
import { CopilotProvider, useCopilot } from "@/components/app/copilot/copilot-provider";
import { useAuth } from "@/components/auth/auth-provider";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { Menu } from "@/components/ui/menu";
import { isCommandShortcut } from "@/lib/command-menu";
import { activeGlobal, FIND_CLIPS_HREF, GLOBAL_NAV, projectLocation, SETTINGS_NAV, type GlobalKey } from "@/lib/navigation";
import { listProjects, type Project } from "@/lib/projects";
import { useStoredFlag } from "@/lib/use-stored-flag";

const ICONS: Record<GlobalKey, LucideIcon> = {
  home: Home,
  projects: Folder,
  shorts: Play,
  schedule: Calendar,
  analytics: BarChart3,
  brand: Layers,
  settings: Settings,
};
const RECENT_PROJECTS = 3;
const COLLAPSE_KEY = "peaksift.sidebar.collapsed";

function GalleryMark({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 40 32" className={className} fill="none" stroke="var(--brand)" strokeWidth="6" strokeLinecap="round" aria-hidden="true">
      <path d="M4 22v5M14.5 14v13M25 5v22M36 14v13" />
    </svg>
  );
}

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
      className={`group flex items-center gap-4 rounded-control transition-[color,background-color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent pointer-coarse:min-h-11 ${
        collapsed ? "justify-center" : ""
      } ${nested ? "min-h-8 px-3 text-small" : "min-h-11 px-3 text-[0.975rem] min-[1150px]:px-5"} ${
        active
          ? nested
            ? "bg-accent/10 font-medium text-accent-soft"
            : "nav-active font-semibold text-foreground"
          : "text-foreground hover:bg-surface-3/70"
      }`}
    >
      {nested ? null : (
        <Icon aria-hidden="true" strokeWidth={1.9} className={`size-[21px] shrink-0 ${active ? "text-accent" : "text-foreground group-hover:text-accent"}`} />
      )}
      <span className={collapsed ? "sr-only" : "min-w-0 truncate"}>{label}</span>
    </Link>
  );
}

/** Ask PeakSift: opens the assistant for the page the creator is on. */
function AskButton({ onNavigate }: { onNavigate?: () => void }) {
  const { open, openCopilot } = useCopilot();
  const words = useMessages().shell;
  return (
    <IconButton
      onClick={() => { onNavigate?.(); openCopilot(); }}
      aria-expanded={open}
      aria-label={words.askPeakSift}
      title={words.askPeakSift}
      className="text-foreground hover:text-accent"
    >
      <Sparkles aria-hidden="true" />
    </IconButton>
  );
}

function CreateNew({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter();
  const { shell: words, project } = useMessages();
  const go = (href: string) => {
    onNavigate?.();
    router.push(href);
  };
  return (
    <Menu
      label={words.createNew}
      align="start"
      side="above"
      triggerClassName="inline-flex size-9 items-center justify-center rounded-control text-foreground hover:bg-surface-2 hover:text-accent focus-visible:outline-2 focus-visible:outline-accent pointer-coarse:size-11"
      trigger={<Plus className="size-5" aria-hidden="true" />}
      items={[
        { label: words.uploadVideo, icon: Upload, onSelect: () => go("/home#start") },
        { label: project.findClips.title, icon: Scissors, onSelect: () => go(FIND_CLIPS_HREF) },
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

  const name = user ? user.email.split("@")[0].split("+")[0] : "";

  return (
    <div className="flex h-full flex-col gap-5 min-[1150px]:gap-7">
      <div className={`flex items-center gap-1 ${collapsed ? "flex-col" : "justify-between"}`}>
        <Link
          href="/home"
          onClick={onNavigate}
          className={`flex min-h-11 items-center gap-2 rounded-control px-1 font-display text-[1.42rem] font-extrabold tracking-[-0.055em] min-[1150px]:text-[1.8rem] rtl:tracking-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${collapsed ? "" : "min-[1150px]:ps-3"}`}
        >
          <GalleryMark className="w-8 shrink-0 min-[1150px]:w-[38px]" />
          <span className={collapsed ? "sr-only" : "whitespace-nowrap"}>PeakSift</span>
        </Link>
        {onToggle ? (
          <IconButton aria-label={collapsed ? words.expandSidebar : words.collapseSidebar} aria-expanded={!collapsed} onClick={onToggle} size="sm">
            {collapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
          </IconButton>
        ) : null}
      </div>

      <ShellSearch open={onSearch} collapsed={collapsed} />

      <nav aria-label={words.mainNav} className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto [scrollbar-width:none] [&_a]:focus-visible:-outline-offset-2">
        {GLOBAL_NAV.map(({ key, href }) => (
          <div key={key}>
            <NavLink
              href={href}
              label={words.nav[key]}
              icon={ICONS[key]}
              active={active === key && !(key === "projects" && current)}
              collapsed={collapsed}
              onNavigate={onNavigate}
            />
            {key === "projects" && active === "projects" && !collapsed && listed.length > 0 ? (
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
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-3">
        <div className={`flex items-center gap-1 ${collapsed ? "flex-col" : "flex-wrap"}`}>
          <div className={collapsed ? "" : "min-w-max flex-1"}>
            <NavLink
              href={SETTINGS_NAV.href}
              label={words.nav.settings}
              icon={Settings}
              active={active === "settings"}
              collapsed={collapsed}
              onNavigate={onNavigate}
            />
          </div>
          <div className={`flex items-center gap-1 ${collapsed ? "flex-col" : "min-[860px]:max-[1150px]:ps-1"}`}>
            <CreateNew onNavigate={onNavigate} />
            <AskButton onNavigate={onNavigate} />
          </div>
        </div>
        {user ? (
          <Menu
            label={collapsed ? words.accountOf(user.email) : words.account}
            namedByContent={!collapsed}
            side="above"
            align="start"
            className="w-full border-t border-border pt-3"
            triggerClassName={`flex min-h-14 w-full items-center gap-3 rounded-control text-start transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              collapsed ? "justify-center px-0" : "px-2.5"
            }`}
            trigger={
              <>
                <span
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-foreground text-sm font-semibold text-background uppercase"
                >
                  {user.email.charAt(0)}
                </span>
                {collapsed ? null : (
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-foreground">{name}</span>
                      {/* The visible lines name the button (a space keeps them apart when read). */}{" "}
                      <span className="sr-only">{user.email}</span>
                      <span className="sr-only">{words.accountMenu}</span>
                    </span>
                    <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-subtle" />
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
    <div className="flex min-h-dvh bg-chrome">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[60] focus:rounded-control focus:bg-foreground focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-background"
      >
        {words.skipToContent}
      </a>
      <aside
        aria-label={words.sidebar}
        className={`sticky top-0 z-40 hidden h-dvh shrink-0 bg-chrome px-3 py-4 transition-[width] duration-200 min-[860px]:block ${
          collapsed ? "w-[4.75rem]" : "w-[12.5rem] min-[1150px]:w-[15.5rem]"
        }`}
      >
        <SidebarContent collapsed={collapsed} onToggle={toggle} onSearch={openMenu} projects={projects} />
      </aside>

      {/* On very wide screens an open Ask PeakSift panel sits beside the page instead of over it. */}
      <div className={`flex min-w-0 flex-1 flex-col transition-[padding] duration-200 ${copilot.open ? "2xl:pe-[28rem]" : ""}`}>
        <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-border bg-chrome px-3 min-[860px]:hidden">
          <IconButton aria-label={words.openNavigation} aria-haspopup="dialog" aria-expanded={drawer} onClick={() => setDrawer(true)}>
            <MenuIcon aria-hidden="true" />
          </IconButton>
          <Link href="/home" className="flex min-h-11 items-center gap-2 rounded-md px-1 font-display text-lg font-extrabold tracking-tight">
            <GalleryMark className="w-7" />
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

        <div className="flex flex-1 flex-col bg-background min-[860px]:border-s min-[860px]:border-border">
          <main id="main" tabIndex={-1} className={`mx-auto w-full max-w-[88rem] flex-1 px-4 outline-none sm:px-6 ${pathname === "/home" ? "pt-3 pb-10" : "py-5 lg:py-7"}`}>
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
  );
}
