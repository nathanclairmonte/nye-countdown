import Link from "next/link";
import clsx from "clsx";

const Footer = (props) => {
    return (
        <footer
            className={clsx(
                "z-[50] mx-auto p-1 selection:bg-cyan-300 selection:text-cyan-900",
                props.className
            )}
        >
            <div className="flex items-center justify-between text-primary-orange hover:opacity-100">
                <div className="text-xs flex items-center gap-1">
                    <p className="text-muted">Made by </p>
                    <Link
                        href="https://www.n4than.com/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pointer-events-auto text-xs opacity-50 hover:opacity-100 transition-opacity"
                    >
                        Nathan
                    </Link>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
