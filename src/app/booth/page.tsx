import type { Metadata } from "next";
import Booth from "@/components/Booth";

export const metadata: Metadata = {
  title: "the booth — virtutobooth",
};

export default function BoothPage() {
  return <Booth />;
}
