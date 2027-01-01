import * as Icons from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";

const serviceIconMap = [
  { match: ["website design"], icon: "Monitor" },
  { match: ["website development"], icon: "Code2" },
  { match: ["brand", "logo"], icon: "Fingerprint" },
  { match: ["graphic"], icon: "Image" },
  { match: ["social media"], icon: "Share2" },
  { match: ["marketing"], icon: "BarChart3" },
  { match: ["video", "motion"], icon: "PlayCircle" },
  { match: ["content", "writing"], icon: "FileText" },
];

const getServiceIcon = (title) => {
  const normalized = title.toLowerCase();
  const found = serviceIconMap.find(({ match }) =>
    match.some((term) => normalized.includes(term))
  );
  return found?.icon || "Sparkles";
};

const ServiceCard = ({ service, index = 0 }) => {
  const Icon = Icons[getServiceIcon(service.title)] || Icons.Sparkles;

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, delay: index * 0.06 }}
      className="group flex h-full min-h-[455px] flex-col overflow-hidden rounded-2xl border border-obsidian-border bg-obsidian-surface shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-gold-400/50 hover:shadow-gold sm:min-h-[475px]"
    >
      <div className="relative flex h-44 shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-obsidian via-obsidian-surface to-obsidian sm:h-48">
        <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-gold-400/10 blur-3xl transition-opacity group-hover:bg-gold-400/20" aria-hidden="true" />
        <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-gold-400/30 bg-obsidian/80 text-gold-400 shadow-gold-sm transition-transform duration-500 group-hover:-translate-y-1">
          <Icon size={36} strokeWidth={1.5} aria-hidden="true" />
        </div>
        <span className="absolute bottom-4 left-5 text-[10px] font-semibold uppercase tracking-[0.22em] text-ivory/45">
          {service.title}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-5 lg:p-4 xl:p-5">
        <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-400">
          PDS Service
        </span>

        <h3 className="mt-2 min-h-[3.4rem] font-display text-lg font-bold leading-tight text-ivory sm:text-xl">
          {service.title}
        </h3>

        <p className="mt-3 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-ivory/60">
          {service.shortDescription}
        </p>

        {service.features?.length > 0 && (
          <ul className="mt-4 min-h-[4.5rem] space-y-1.5">
            {service.features.slice(0, 3).map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-xs text-ivory/55">
                <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-gold-400" aria-hidden="true" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto grid gap-2 pt-6">
          <Link
            to={"/services/" + service._id}
            className="inline-flex items-center justify-center gap-1.5 py-1 text-xs font-semibold text-ivory/70 transition-colors hover:text-gold-400 sm:text-sm"
            aria-label={"Read more about " + service.title}
          >
            Read More <ArrowRight size={15} />
          </Link>
          <Link
            to={"/contact?service=" + encodeURIComponent(service.title)}
            className="btn-ghost w-full px-3 py-2.5 text-xs sm:text-sm"
            aria-label={"Enquiry now for " + service.title}
          >
            Enquiry Now
          </Link>
        </div>
      </div>
    </motion.article>
  );
};

export default ServiceCard;
