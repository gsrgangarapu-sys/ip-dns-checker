import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/editorial-policy")({
  head: () => ({
    meta: [
      { title: "About DNSChecker and Our Editorial Policy" },
      { name: "description", content: "How to read DNSChecker results and how DNSChecker guides document network examples, limitations, and sources." },
    ],
    links: [{ rel: "canonical", href: "https://www.dnschecker.space/editorial-policy" }],
  }),
  component: EditorialPolicy,
});

function EditorialPolicy() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-6 py-14">
        <h1 className="text-3xl font-bold">About DNSChecker and our editorial policy</h1>
        <p>DNSChecker provides public tools for inspecting DNS records, IP addresses, email authentication, and TLS certificates. A lookup shows an observation at a point in time. Results can vary by resolver, network, and cache.</p>
        <h2 className="text-xl font-semibold">Examples and sources</h2>
        <p>Technical guides should cite the relevant standard or provider documentation. Example results should identify the query and whether the output is illustrative or was measured. A diagnostic observation can help narrow a problem without proving its cause.</p>
        <h2 className="text-xl font-semibold">Editorial review</h2>
        <p>DNSChecker is the site publisher. Drafts should be checked for source accuracy, distinct search intent, and reproducibility before publication. A site byline identifies the publisher. Named reviewers are credited when their involvement is documented.</p>
        <p><Link className="underline" to="/blog">Browse the technical guides</Link> or <Link className="underline" to="/tools">open the network tools</Link>.</p>
      </main>
      <SiteFooter />
    </div>
  );
}

