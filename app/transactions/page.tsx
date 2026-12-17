import { Suspense } from "react";
import { TransactionsView } from "@/components/TransactionsView";

export const metadata = { title: "Transactions · Real estate CRM demo" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <TransactionsView />
    </Suspense>
  );
}
