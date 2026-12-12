import { Link } from "react-router-dom";
import { Layers, Sparkles } from "lucide-react";
import styles from "./Practice.module.css";

export default function Practice() {
  return (
    <div className={styles.page}>
      <section className={styles.card}>
        <span className={styles.iconWrap} aria-hidden="true">
          <Sparkles size={26} />
        </span>
        <span className={styles.badge}>Bientôt disponible</span>
        <h1 className={styles.title}>Pratiquer</h1>
        <p className={styles.description}>
          Les modules Phrasal verbs &amp; Idioms et Mini-drills de grammaire
          B1–C1 arrivent très bientôt ici.
        </p>
        <Link to="/revision" className={styles.linkButton}>
          <Layers size={18} aria-hidden="true" />
          <span>Aller aux révisions</span>
        </Link>
      </section>
    </div>
  );
}
