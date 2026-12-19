import Head from "next/head";
import { useEffect, useRef, useState } from "react";
import Logo from "@/graphics/Logo";
import { Field, Form, Formik } from "formik";
import * as yup from "yup";

const STONE_RING =
  "conic-gradient(from 12deg, #f4e7d4 0 18deg, #c9b08e 18deg 22deg, #efe2d0 22deg 40deg, #b89a76 40deg 44deg, #f7efe4 44deg 62deg, #c4aa88 62deg 66deg, #eadcc8 66deg 84deg, #b49270 84deg 88deg, #f3e6d3 88deg 106deg, #c7ad8b 106deg 110deg, #f8f1e6 110deg 128deg, #b99774 128deg 132deg, #efe3d1 132deg 150deg, #c3a784 150deg 154deg, #f6ecdf 154deg 172deg, #b8906c 172deg 176deg, #f4e8d6 176deg 194deg, #c9b08e 194deg 198deg, #efe2d0 198deg 216deg, #b89a76 216deg 220deg, #f7efe4 220deg 238deg, #c4aa88 238deg 242deg, #eadcc8 242deg 260deg, #b49270 260deg 264deg, #f3e6d3 264deg 282deg, #c7ad8b 282deg 286deg, #f8f1e6 286deg 304deg, #b99774 304deg 308deg, #efe3d1 308deg 326deg, #c3a784 326deg 330deg, #f6ecdf 330deg 348deg, #b8906c 348deg 352deg, #f4e8d6 352deg 360deg)";

export default function Home() {
  const successDialogRef = useRef<HTMLDialogElement>(null);
  const wellRef = useRef<HTMLButtonElement>(null);
  const splashTimer = useRef<number | null>(null);
  const alive = useRef(true);
  const [splashKey, setSplashKey] = useState(0);
  const [splashing, setSplashing] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    return () => {
      alive.current = false;
      if (splashTimer.current !== null) {
        window.clearTimeout(splashTimer.current);
      }
    };
  }, []);

  return (
    <>
      <Head>
        <title>许愿池 | FGACYC</title>
        <meta name="description" content="许愿池 | FGACYC" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      </Head>
      <main className="flex min-h-screen flex-col items-center bg-[url('/phone_bg.jpg')] bg-cover bg-center px-5 py-12">
        <Logo className="mt-3 h-auto w-full" />

        <div className="mt-6 flex w-full max-w-md flex-col overflow-hidden rounded-[2rem] border border-[#e7dccb] bg-[#f7f1e6] text-[#4a3f32] shadow-[0_16px_40px_rgba(74,63,50,0.12)]">
          <div className="px-5 pt-5 pb-2 text-center">
            <h1 className="mt-0.5 text-lg font-semibold text-[#3f3429]">
              2026的最后几天, 你想要成就什么?
            </h1>
          </div>
          <Formik
            initialValues={{ name: "", messageBody: "" }}
            validationSchema={yup.object().shape({
              name: yup.string().required("姓名不能为空"),
              messageBody: yup.string().required("留言不能为空"),
            })}
            onSubmit={async (values, { setSubmitting, resetForm }) => {
              wellRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "center",
              });
              const reduceMotion = window.matchMedia(
                "(prefers-reduced-motion: reduce)",
              ).matches;
              if (!reduceMotion) {
                setSplashKey((key) => key + 1);
                setSplashing(true);
                await new Promise<void>((resolve) => {
                  if (splashTimer.current !== null) {
                    window.clearTimeout(splashTimer.current);
                  }
                  splashTimer.current = window.setTimeout(
                    () => resolve(),
                    2000,
                  );
                });
                if (!alive.current) return;
                setSplashing(false);
              }
              setPending(true);
              try {
                const res = await fetch("/api/post", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    name: values.name.trim(),
                    message: values.messageBody.trim(),
                  }),
                });
                if (!res.ok) throw new Error("request failed");
                resetForm();
                if (!alive.current) return;
                successDialogRef.current?.showModal();
              } finally {
                if (!alive.current) return;
                setPending(false);
                setSubmitting(false);
              }
            }}
          >
            {({ isSubmitting, errors }) => (
              <Form className="flex flex-col gap-4 px-5 pt-2 pb-5 text-sm">
                <button
                  ref={wellRef}
                  type="submit"
                  disabled={isSubmitting || pending || splashing}
                  aria-label="投入许愿池"
                  aria-busy={pending}
                  className="relative mx-auto aspect-square w-[min(100%,15.5rem)] cursor-pointer border-0 bg-transparent p-0 transition hover:scale-[1.02] active:scale-[0.98] disabled:cursor-default disabled:hover:scale-100"
                >
                  <div className="absolute inset-0 rounded-full bg-[#cbb89a] shadow-[0_16px_28px_rgba(63,52,41,0.28)]" />
                  <div
                    className="absolute inset-[7%] rounded-full shadow-[inset_0_6px_10px_rgba(255,248,238,0.55),inset_0_-8px_12px_rgba(92,68,42,0.28)]"
                    style={{ background: STONE_RING }}
                  />
                  <div className="absolute inset-[17%] rounded-full bg-[#6d5640] shadow-[inset_0_7px_10px_rgba(255,236,214,0.22),inset_0_-8px_12px_rgba(36,22,10,0.5)]" />
                  <div className="absolute inset-[21%] overflow-hidden rounded-full bg-[radial-gradient(circle_at_50%_40%,#b7d4e2_0%,#8ec5d4_40%,#3d7c90_76%,#245868_100%)] shadow-[inset_0_14px_24px_rgba(16,40,52,0.5)]">
                    <div className="absolute top-[13%] left-[18%] h-[18%] w-[34%] rounded-full bg-white/25 blur-[2px]" />
                    {pending && !splashing ? (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="size-[42%] animate-spin rounded-full border-2 border-white/25 border-t-white" />
                        <span className="absolute size-[22%] animate-pulse rounded-full bg-white/35" />
                      </div>
                    ) : null}
                    {splashing ? (
                      <div key={splashKey} className="absolute inset-0">
                        <span className="well-ripple absolute top-1/2 left-1/2 size-[34%] rounded-full border-[3px] border-white [animation-delay:0.55s]" />
                        <span className="well-ripple absolute top-1/2 left-1/2 size-[50%] rounded-full border-2 border-[#e8f7fb] [animation-delay:0.72s]" />
                        <span className="well-ripple absolute top-1/2 left-1/2 size-[66%] rounded-full border-2 border-white/80 [animation-delay:0.9s]" />
                      </div>
                    ) : null}
                  </div>
                  {splashing ? (
                    <span
                      key={splashKey}
                      className="well-drop pointer-events-none absolute left-1/2 size-3.5 rounded-full bg-[#f8f1e4] shadow-[0_8px_10px_rgba(36,24,12,0.35)]"
                    />
                  ) : null}
                </button>
                <p className="px-1 text-center text-sm text-[#8a735c]">
                  {pending ? "投入中…" : "写下愿望，点击池水投入"}
                </p>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="name" className="text-[#6b5a48]">
                    姓名
                  </label>
                  <Field
                    id="name"
                    name="name"
                    autoComplete="name"
                    className={`w-full rounded-xl bg-[#fffdf9] px-3 py-2 text-[#3f3429] ring-1 outline-none placeholder:text-[#b3a394] focus:ring-2 ${
                      errors.name
                        ? "ring-red-400 focus:ring-red-400"
                        : "ring-[#e6d9c6] focus:ring-[#c4a484]"
                    }`}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="messageBody" className="text-[#6b5a48]">
                    留言
                  </label>
                  <div
                    className={`flex min-h-[120px] overflow-hidden rounded-xl bg-[#fffdf9] ring-1 focus-within:ring-2 ${
                      errors.messageBody
                        ? "ring-red-400 focus-within:ring-red-400"
                        : "ring-[#e6d9c6] focus-within:ring-[#c4a484]"
                    }`}
                  >
                    <span
                      className="cursor-default border-r border-[#eadfce] bg-[#f3eadc] px-3 py-2 text-[#8a735c] select-none"
                      aria-hidden
                    >
                      我想
                    </span>
                    <Field
                      as="textarea"
                      id="messageBody"
                      name="messageBody"
                      rows={4}
                      className="min-h-[120px] flex-1 resize-y border-0 bg-transparent px-3 py-2 text-[#3f3429] outline-none"
                      aria-label="留言内容（我想 为固定开头）"
                    />
                  </div>
                </div>
              </Form>
            )}
          </Formik>
        </div>

        <dialog
          ref={successDialogRef}
          className="fixed top-1/2 left-1/2 w-[min(100%,24rem)] max-w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 border-0 bg-transparent p-0 backdrop:bg-[#3f3429]/40"
          aria-labelledby="success-dialog-title"
          aria-describedby="success-dialog-desc"
        >
          <div className="flex w-full flex-col overflow-hidden rounded-2xl border border-[#e7dccb] bg-[#f7f1e6] text-[#4a3f32] shadow-[0_16px_40px_rgba(74,63,50,0.18)]">
            <div className="border-b border-[#eadfce] px-5 py-3">
              <span
                id="success-dialog-title"
                className="text-sm font-semibold text-[#3f3429]"
              >
                提示
              </span>
            </div>
            <div className="flex flex-col gap-4 p-5">
              <p id="success-dialog-desc" className="leading-relaxed">
                提交成功！你的梦想已保存。
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  autoFocus
                  className="rounded-xl bg-[#8d6b4e] px-5 py-2 text-sm font-medium text-[#fbf6ef] transition outline-none hover:bg-[#7a5c42]"
                  onClick={() => successDialogRef.current?.close()}
                >
                  再写一条
                </button>
              </div>
            </div>
          </div>
        </dialog>
      </main>
    </>
  );
}
