import Layout from "@/components/Layout";
import Celebration from "@/components/Celebration";
import Countdown from "@/components/Countdown";
import ProgressBar from "@/components/ProgressBar";
import { readYear } from "@/lib/year";
import { useCurrentSecond } from "@/lib/useCurrentSecond";

export async function getServerSideProps() {
    // Use UTC as default for initial render of open graph image
    return { props: { ogProgress: readYear(Date.now(), "UTC").progress } };
}

function Now({ second }) {
    const { phase, year, timeLeft, progress } = readYear(second * 1000);

    if (phase === "celebration") return <Celebration />;

    return (
        <div className="relative w-full h-screen flex flex-col items-center justify-center">
            {phase === "countdown" && (
                <ProgressBar progress={progress} nextYear={year + 1} />
            )}
            <Countdown timeLeft={timeLeft} isFinal={phase === "final"} />
        </div>
    );
}

export default function Home({ ogProgress }) {
    const second = useCurrentSecond();

    return (
        <Layout ogProgress={ogProgress}>
            <div className="absolute z-[50] flex h-full w-full flex-col items-center justify-center">
                {second !== null && <Now second={second} />}
            </div>
        </Layout>
    );
}
