export const metadata = {
  title: {
    default: 'Admin - Tropas Polares',
    template: '%s | Admin - Tropas Polares',
  },
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
