const icons = import.meta.glob('./assets/account_icons/*.png', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
});

export default function AccountIcon({ accountId }) {
    const src = icons[`./assets/account_icons/${accountId}.png`] ?? icons['./assets/account_icons/0.png'];
    return <img height={32} src={src} alt="account icon" />;
}
