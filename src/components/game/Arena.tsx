import { Check, Volume2, VolumeX } from "lucide-react";
import { BagGame, ComboGame, QuizGame, ReactionGame } from "@/components/game/games";
import { MemoryGame, SlipGame, TargetsGame } from "@/components/game/focus-games";
import { CountGame, FindGame } from "@/components/game/hall-games";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { toggleSound, useQuests } from "@/lib/quests";
import { playBell } from "@/lib/sound";

const games = [
  { id: "bag", label: "Груша", Game: BagGame },
  { id: "reaction", label: "Реакція", Game: ReactionGame },
  { id: "combo", label: "Лапи", Game: ComboGame },
  { id: "targets", label: "Ціль", Game: TargetsGame },
  { id: "slip", label: "Ухил", Game: SlipGame },
  { id: "memory", label: "Пам'ять", Game: MemoryGame },
  { id: "find", label: "Знайди в залі", Game: FindGame },
  { id: "count", label: "Рахунок", Game: CountGame },
  { id: "quiz", label: "Твій формат", Game: QuizGame },
] as const;

export function Arena() {
  const { done, sound } = useQuests();
  return (
    <section id="arena" className="scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <h2 className="text-display text-[clamp(2.1rem,6vw,4.25rem)]">Розминка просто тут</h2>
        <p className="mt-5 max-w-xl text-muted-foreground sm:text-lg">
          Вісім коротких квестів на швидкість, реакцію та увагу. А тест «Твій формат» підкаже, з
          чого почати.
        </p>
        <Button
          variant="ghost"
          className="mt-4 -ml-3"
          aria-pressed={sound}
          onClick={() => {
            toggleSound();
            playBell();
          }}
        >
          {sound ? <Volume2 /> : <VolumeX />} {sound ? "Звук увімкнено" : "Увімкнути звук"}
        </Button>
        <Tabs defaultValue="bag" className="mt-6">
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-b-none bg-transparent p-0">
            {games.map((game) => (
              <TabsTrigger
                key={game.id}
                value={game.id}
                className="h-12 shrink-0 gap-2 rounded-b-none px-3.5 text-base font-semibold data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-none sm:px-6"
              >
                {game.label}
                {done.includes(game.id) && <Check className="size-4" aria-label="пройдено" />}
              </TabsTrigger>
            ))}
          </TabsList>
          {games.map(({ id, Game }) => (
            <TabsContent key={id} value={id} className="mt-0 rounded-b-xl bg-card p-5 sm:p-10">
              <Game />
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  );
}
