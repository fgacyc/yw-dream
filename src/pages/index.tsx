import Head from "next/head";
import Image from "next/image";
import { useRef } from "react";
import title from "@/graphics/title.png";
import { Field, Form, Formik } from "formik";
import * as yup from "yup";

export default function Home() {
  const successDialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <Head>
        <title>梦想这回事 | FGACYC YWKL</title>
        <meta name="description" content="梦想这回事 | FGACYC YWKL" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <main className="flex min-h-screen px-5 py-12 flex-col items-center bg-[url('/phone_bg.jpg')] bg-cover bg-center">
        <Image
        src={title}
        alt="梦想这回事 | FGACYC YWKL"
        width={1000}
        height={1000}
        priority
        className="w-full object-cover"
        />
        
        <div
          className="mt-6 flex w-full max-w-2xl flex-col bg-[#c0c0c0] font-['Tahoma','MS_Sans_Serif','Segoe_UI',sans-serif] shadow-[2px_2px_0_#000]"
          style={{
            borderWidth: 2,
            borderStyle: "solid",
            borderColor: "#dfdfdf #404040 #404040 #dfdfdf",
          }}
        >
          <div className="flex h-[22px] shrink-0 items-center justify-between gap-1 bg-[#000080] px-1 py-0.5">
            <span className="min-w-0 truncate pl-0.5 text-[11px] font-bold leading-none text-white">
              梦想这回事 — FGACYC YWKL
            </span>
            <div className="flex shrink-0 gap-[2px]">
              <span
                className="flex h-[14px] w-[16px] items-center justify-center bg-[#c0c0c0] text-[10px] leading-none text-black"
                style={{
                  borderWidth: 1,
                  borderStyle: "solid",
                  borderColor: "#dfdfdf #404040 #404040 #dfdfdf",
                }}
                aria-hidden
              >
                _
              </span>
              <span
                className="flex h-[14px] w-[16px] items-center justify-center bg-[#c0c0c0] text-[9px] leading-none text-black"
                style={{
                  borderWidth: 1,
                  borderStyle: "solid",
                  borderColor: "#dfdfdf #404040 #404040 #dfdfdf",
                }}
                aria-hidden
              >
                □
              </span>
              <span
                className="flex h-[14px] w-[16px] items-center justify-center bg-[#c0c0c0] text-[11px] font-bold leading-none text-black"
                style={{
                  borderWidth: 1,
                  borderStyle: "solid",
                  borderColor: "#dfdfdf #404040 #404040 #dfdfdf",
                }}
                aria-hidden
              >
                ×
              </span>
            </div>
          </div>
          <div className="p-1">
            <div className="bg-white p-2">
              <Formik
                initialValues={{ name: "", messageBody: "" }}
                validationSchema={yup.object().shape({
                  name: yup.string().required("姓名不能为空"),
                  messageBody: yup.string().required("留言不能为空"),
                })}
                onSubmit={async (values, { setSubmitting, resetForm }) => {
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
                    successDialogRef.current?.showModal();
                  } finally {
                    setSubmitting(false);
                  }
                }}
              >
                {({ isSubmitting,errors }) => (
                  <Form className="flex flex-col gap-3 text-[11px] text-black">
                    <div className="flex flex-col gap-0.5">
                      <label htmlFor="name" className="leading-none">
                        姓名
                      </label>
                      <Field
                        id="name"
                        name="name"
                        autoComplete="name"
                        className="w-full bg-white px-1 py-0.5 outline-none"
                        style={{
                          borderWidth: 2,
                          borderStyle: "solid",
                          borderColor: errors.name ? "#ff0000" : "#404040 #dfdfdf #dfdfdf #404040",
                        }}
                      />
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <label htmlFor="messageBody" className="leading-none">
                        留言
                      </label>
                      <div
                        className="flex min-h-[88px] items-stretch bg-white"
                        style={{
                          borderWidth: 2,
                          borderStyle: "solid",
                          borderColor: errors.messageBody ? "#ff0000" : "#404040 #dfdfdf #dfdfdf #404040",
                        }}
                      >
                        <span
                          className="cursor-default select-none whitespace-nowrap border-r border-[#808080] bg-[#c0c0c0] px-1 py-0.5 pt-1 text-[11px] leading-normal text-black"
                          aria-hidden
                        >
                          我想
                        </span>
                        <Field
                          as="textarea"
                          id="messageBody"
                          name="messageBody"
                          rows={4}
                          className="min-h-[88px] flex-1 resize-y border-0 bg-white px-1 py-0.5 text-[11px] leading-normal text-black outline-none"
                          aria-label="留言内容（我想 为固定开头）"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end pt-0.5">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="bg-[#c0c0c0] px-3 py-0.5 font-bold text-black enabled:active:border-[#404040] enabled:active:border-b-[#dfdfdf] enabled:active:border-l-[#404040] enabled:active:border-r-[#dfdfdf] enabled:active:border-t-[#404040] disabled:opacity-60"
                        style={{
                          borderWidth: 2,
                          borderStyle: "solid",
                          borderColor: "#dfdfdf #404040 #404040 #dfdfdf",
                        }}
                      >
                        确定
                      </button>
                    </div>
                  </Form>
                )}
              </Formik>
            </div>
          </div>
        </div>

        <dialog
          ref={successDialogRef}
          className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(100%,24rem)] max-w-[calc(100vw-2rem)] border-0 bg-transparent p-0 font-['Tahoma','MS_Sans_Serif','Segoe_UI',sans-serif] backdrop:bg-black/45"
          aria-labelledby="success-dialog-title"
          aria-describedby="success-dialog-desc"
        >
          <div
            className="flex w-full flex-col bg-[#c0c0c0] shadow-[2px_2px_0_#000]"
            style={{
              borderWidth: 2,
              borderStyle: "solid",
              borderColor: "#dfdfdf #404040 #404040 #dfdfdf",
            }}
          >
            <div className="flex h-[22px] shrink-0 items-center bg-[#000080] px-1 py-0.5">
              <span
                id="success-dialog-title"
                className="pl-0.5 text-[11px] font-bold leading-none text-white"
              >
                提示
              </span>
            </div>
            <div className="flex flex-col gap-3 p-3 text-[11px] text-black">
              <p id="success-dialog-desc" className="leading-snug">
                提交成功！你的梦想已保存。
              </p>
              <div className="flex justify-center">
                <button
                  type="button"
                  autoFocus
                  className="bg-[#c0c0c0] px-4 py-0.5 font-bold text-black outline-none enabled:active:border-[#404040] enabled:active:border-b-[#dfdfdf] enabled:active:border-l-[#404040] enabled:active:border-r-[#dfdfdf] enabled:active:border-t-[#404040]"
                  style={{
                    borderWidth: 2,
                    borderStyle: "solid",
                    borderColor: "#dfdfdf #404040 #404040 #dfdfdf",
                  }}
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
