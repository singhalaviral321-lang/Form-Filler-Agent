import { NavLink } from 'react-router-dom';
import { User, FileText, Briefcase, Settings, LayoutDashboard } from 'lucide-react';

const Sidebar = () => {
    const links = [
        { to: "/profile", icon: User, label: "Profile" },
        { to: "/resume", icon: FileText, label: "Resume Tailor" },
        { to: "/applications", icon: Briefcase, label: "Applications" },
        { to: "/settings", icon: Settings, label: "Settings" },
    ];

    return (
        <div style={styles.sidebar}>
            <div style={styles.header}>
                <div style={styles.logoBox}>
                    <LayoutDashboard color="white" size={24} />
                </div>
                <div>
                    <h1 style={styles.logoText}>JobAgent</h1>
                    <span style={styles.versionText}>v1.0 Local</span>
                </div>
            </div>

            <nav style={styles.nav}>
                {links.map((link) => (
                    <NavLink
                        key={link.to}
                        to={link.to}
                        style={({ isActive }) => ({
                            ...styles.navLink,
                            ...(isActive ? styles.navLinkActive : {})
                        })}
                    >
                        <link.icon size={20} />
                        <span style={{ fontWeight: 500 }}>{link.label}</span>
                    </NavLink>
                ))}
            </nav>

            <div style={styles.footer}>
                <div style={styles.userRow}>
                    <div style={styles.avatar}>
                        <img src="https://ui-avatars.com/api/?name=User&background=6366f1&color=fff" alt="Avatar" style={{width:'100%', height:'100%'}} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={styles.userName}>Job Seeker</p>
                        <p style={styles.userStatus}>Agent Active</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

const styles = {
    sidebar: {
        width: '260px',
        height: '100vh',
        background: '#131320',
        borderRight: '1px solid #1e1e30',
        display: 'flex',
        flexDirection: 'column',
        position: 'sticky',
        top: 0,
    },
    header: {
        padding: '24px',
        borderBottom: '1px solid #1e1e30',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
    },
    logoBox: {
        width: '40px',
        height: '40px',
        background: '#7c6af7',
        borderRadius: '10px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoText: {
        margin: 0,
        fontSize: '18px',
        fontWeight: '800',
        color: 'white',
        lineHeight: 1.1,
    },
    versionText: {
        fontSize: '10px',
        color: '#7c6af7',
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: '1px',
    },
    nav: {
        flex: 1,
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
    },
    navLink: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '12px 16px',
        borderRadius: '8px',
        color: '#94a3b8',
        textDecoration: 'none',
        fontSize: '14px',
        transition: 'all 0.2s',
    },
    navLinkActive: {
        background: 'rgba(124, 106, 247, 0.1)',
        color: '#7c6af7',
        border: '1px solid rgba(124, 106, 247, 0.2)',
    },
    footer: {
        padding: '16px',
        borderTop: '1px solid #1e1e30',
        background: 'rgba(0,0,0,0.2)',
    },
    userRow: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
    },
    avatar: {
        width: '32px',
        height: '32px',
        borderRadius: '50%',
        overflow: 'hidden',
        border: '1px solid #3a3a5c',
    },
    userName: {
        margin: 0,
        fontSize: '13px',
        fontWeight: '600',
        color: 'white',
    },
    userStatus: {
        margin: 0,
        fontSize: '11px',
        color: '#94a3b8',
    },
};

export default Sidebar;
