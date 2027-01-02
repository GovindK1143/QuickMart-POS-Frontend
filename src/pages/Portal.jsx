import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import BrandLogo from "../components/BrandLogo";

export default function Portal() {
  return (
    <main className="vb-welcome">
      <section>
        <header>
          <BrandLogo />
        </header>
        <div className="vb-welcome-content">
          <h1>
            VillageBasket
            <br />
            <em>Employee Portal</em>
          </h1>
          <p>Sign in as a Super Admin, Store Manager or Store Employee.</p>
          <ul>
            {[
              "Centralized management",
              "Store operations",
              "Inventory & orders",
              "POS billing",
              "Reports & analytics",
            ].map((label) => (
              <li key={label}>
                <Check size={21} strokeWidth={3} />
                {label}
              </li>
            ))}
          </ul>
          <Link to="/login">
            Employee login <ArrowRight size={20} />
          </Link>
        </div>
        <div className="vb-welcome-photo" aria-hidden="true"></div>
      </section>
    </main>
  );
}
