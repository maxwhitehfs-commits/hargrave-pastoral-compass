import {
  AlertTriangle,
  Brain,
  Cloud,
  CloudLightning,
  Dumbbell,
  Hand,
  Heart,
  LogOut,
  Megaphone,
  MessageSquareWarning,
  Palette,
  Rocket,
  Share2,
  ShieldAlert,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
  Trophy,
  Users,
  Volume2,
  Wind,
} from "lucide-react";
import type { BehaviourIconId } from "@/types/classcharts";

export function BehaviourIcon({
  icon,
  className = "h-8 w-8",
}: {
  icon: BehaviourIconId;
  className?: string;
}) {
  switch (icon) {
    case "teamwork":
      return <Users className={className} />;
    case "progress":
      return <TrendingUp className={className} />;
    case "thinking":
      return <Brain className={className} />;
    case "creativity":
      return <Palette className={className} />;
    case "motivation":
      return <Wind className={className} />;
    case "ontask":
      return <ThumbsUp className={className} />;
    case "helping":
      return <Share2 className={className} />;
    case "caring":
      return <Heart className={className} />;
    case "retaining":
      return <Sparkles className={className} />;
    case "strength":
      return <Dumbbell className={className} />;
    case "good":
      return <Rocket className={className} />;
    case "star":
      return <Trophy className={className} />;
    case "general":
      return <Cloud className={className} />;
    case "refusing":
      return <Hand className={className} />;
    case "shouting":
      return <Megaphone className={className} />;
    case "rowdy":
      return <Volume2 className={className} />;
    case "outofseat":
      return <LogOut className={className} />;
    case "talking":
      return <MessageSquareWarning className={className} />;
    case "disruption":
      return <CloudLightning className={className} />;
    case "defiance":
      return <ThumbsDown className={className} />;
    case "bullying":
      return <ShieldAlert className={className} />;
    case "detention":
      return <AlertTriangle className={className} />;
  }
}