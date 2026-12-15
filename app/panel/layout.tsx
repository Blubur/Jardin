// Página privada o de cuenta: que no salga en Google.
export const metadata = {
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
