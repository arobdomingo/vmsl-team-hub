import { Outlet, Link, NavLink, useLocation, useNavigation } from "react-router-dom";

export default function Layout() {
    const navigation = useNavigation();
    const { pathname } = useLocation();
    const match = pathname.match(/^\/team\/([^/]+)\/([^/]+)\/([^/]+)/);
    const base = match?.[0];
    return <div className="min-h-screen">
        <a href="#main" className="skip-link">Skip to content</a>
        <header className="site-header"><div className="mx-auto max-w-7xl px-6 py-5 flex items-center justify-between gap-4">
            <Link to="/" className="flex items-center gap-3"><span className="brand-mark">V</span><span className="font-bold text-lg">VMSL <span className="font-normal text-emerald-200">/ Team Hub</span></span></Link>
            <Link to="/" className="text-sm text-emerald-100">Find a team</Link>
        </div></header>
        <main id="main" tabIndex={-1} className="mx-auto max-w-7xl px-6 py-8">
            {base && <nav aria-label="Team pages" className="nav-tabs">{[["", "Overview"], ["/schedule", "Fixtures"], ["/goals", "Goals"], ["/scorers", "Scorers"], ["/mvps", "MVPs"], ["/shutouts", "Shutouts"]].map(([path, label]) => <NavLink key={path} end to={base + path}>{label}</NavLink>)}</nav>}
            {navigation.state === "loading" && <p role="status">Loading page...</p>}
            <Outlet key={pathname} />
        </main>
        <div className="mx-auto max-w-7xl px-6"><footer>Data from <a className="underline" href="https://vmslsoccer.com">VMSL</a> · Not affiliated with VMSL · Updates may be delayed</footer></div>
    </div>;
}
