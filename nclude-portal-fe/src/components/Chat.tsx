import React, { useEffect, useRef } from "react";
import nclude from "../assets/nclude-logo.svg";
import ReactMarkdown from 'react-markdown';

type ChatMessage = {
  text: string;
  timestamp: string;
  sender: "user" | "bot";
};

type ChatProps = {
  chat: ChatMessage[];
  isStreaming?: boolean;
};

const Chat = ({ chat, isStreaming = false }: ChatProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to the latest message
  useEffect(() => {
    if (containerRef.current) {
      if (isStreaming) {
        // During streaming: instant scroll (no animation = no jumping)
        containerRef.current.scrollTop = containerRef.current.scrollHeight;
      } else {
        // After streaming: smooth scroll for user-initiated messages
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, [chat, isStreaming]);

  // Function to format messages (bold + numbered list support)
  const formatMessage = (message: string) => {
    return message
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") // Convert **bold** to <strong>
      .replace(/\n(\d+)\.\s/g, "<br/><span class='font-semibold'>$1.</span> "); // Preserve numbered lists
  };

  return (
    <div ref={containerRef} className="w-full rounded-lg overflow-y-auto p-2">
      {chat.map((message, index) => {
        const isEven = message.sender === "bot";
        const formattedTime = new Date(message.timestamp).toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });
        const formattedDate = new Date(message.timestamp).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
        });

        return (
          <div
            className="flex items-start mb-3"
            key={index}
            aria-live="polite"
            aria-atomic="true"
          >
            <div className={`flex items-center ${isEven ? "flex-row" : "flex-row-reverse"} w-full`}>
              <img
                src={nclude}
                alt="Bot Icon"
                className="w-8 h-8 rounded-full shadow-md"
              />
              <div
                className={`ml-2 p-3 rounded-lg text-sm shadow-md ${isEven ? "chat-even" : "chat-odd"
                  } w-full max-w-[80%] sm:max-w-[70%] md:max-w-[60%] lg:max-w-[50%]`}
              >
                {/* <p
                  className="whitespace-pre-wrap font-sans leading-normal"
                  dangerouslySetInnerHTML={{ __html: formatMessage(message) }}
                ></p> */}
                <ReactMarkdown>{message.text}</ReactMarkdown>
                <div className={`text-xs mt-1 text-right ${isEven ? "text-white" : "text-gray-500"}`}>
                  {formattedTime}, {formattedDate}
                </div>
              </div>
            </div>
          </div>
        );
      })}
      <div ref={chatEndRef} />
    </div>
  );
};

export default Chat;