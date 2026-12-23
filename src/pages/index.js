import Layout from "@/components/Layout";
import Countdown from "@/components/Countdown";
import ProgressBar from "@/components/ProgressBar";
import Show from "@/components/Show";
import { readYear } from "@/lib/year";
import { useCurrentSecond } from "@/lib/useCurrentSecond";

export async function getServerSideProps() {
    // Use UTC as default for initial render of open graph image
    return { props: { ogProgress: readYear(Date.now(), "UTC").progress } };
}

function Now({ second }) {
    const now = readYear(second * 1000);
    // the bar fades out under the first number, so it keeps what it showed last
    const { progress, nextYear, timeLeft } =
        now.phase === "final" ? readYear(now.party.midnight - 60_000) : now;

    return (
        <>
            {now.phase !== "celebration" && (
                <div
                    data-hidden={now.phase === "final"}
                    className="group absolute inset-0 flex justify-center data-[hidden=true]:invisible data-[hidden=true]:opacity-0 data-[hidden=true]:[transition:opacity_160ms_ease-out,visibility_0s_160ms] motion-reduce:!transition-none"
                >
                    <ProgressBar progress={progress} nextYear={nextYear} />
                    <Countdown timeLeft={timeLeft} />
                </div>
            )}
            <Show
                phase={now.phase}
                secondsLeft={now.secondsLeft}
                year={now.party.year}
                midnight={now.party.midnight}
            />
        </>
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
