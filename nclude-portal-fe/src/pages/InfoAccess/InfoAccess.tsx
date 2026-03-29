import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Header from "../../components/Header";
import OpportunityForm from "../../components/OpportunityForm";
import SideBar from "../../components/Sidebar";
import "../../../node_modules/bootstrap/dist/css/bootstrap.min.css";
import "../../../node_modules/bootstrap/dist/js/bootstrap.min.js";
import {
  ASK_INFO_BOT,
  FETCH_INFO_CHATS,
} from "../../utils/constants";
import {
  makeAuthenticatedGet,
  makeAuthenticatedPost,
} from "../../utils/fetchUtils";
import BouncingDotsLoader from "../../components/LoadingDots";
import { useFontSize } from "../../components/contexts/AccessibilityContext";
import Chat from "../../components/Chat";
import useWindowWidth from "../../utils/windowWidth";
import send from "../../assets/send.svg";

import io from "socket.io-client";
import axios from "axios";

function InfoAccess() {
  const navigate = useNavigate();

  const mainRef = useRef<HTMLInputElement>(null);
  const location = useLocation();

  const { fontSize } = useFontSize();

  type ChatMessage = {
    text: string;
    timestamp: string;
    sender: "user" | "bot";
  };

  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [prompt, setPrompt] = useState("");
  const [sendDisabled, setSendDisabled] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [chatId, setChatId] = useState("");
  const [message, setMessage] = useState("Working on it");
  const [intervalId, setIntervalId] = useState(null);
  const [uuid] = useState(() => crypto.randomUUID());
  const [displayStatus, setDisplayStatus] = useState<"chatbot" | "news">(
    "chatbot"
  );
  const [jobs, setJobs] = useState<any[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);

  const scrollableDivRef = useRef<HTMLDivElement>(null);
  const scrollToBottom = () => {
    const scrollDiv = scrollableDivRef.current;
    if (scrollDiv) {
      // Check if the ref is not null
      scrollDiv.scrollTop = scrollDiv.scrollHeight;
    }
  };

  function handleInputChange(event: any): void {
    setPrompt(event.target.value);
  }

  function handlePromptSubmit(event: any): void {
    const userId = localStorage.getItem("userId") || "";
    event.preventDefault();
    setSendDisabled(true);
    setMessage("Working on it");
    setChat((chat) => [
      ...chat,
      {
        text: prompt,
        timestamp: new Date().toISOString(),
        sender: "user",
      },
    ]);
    sendChatMessage(prompt)
    setPrompt("");
  }

  /*
  const fetchChats = () => {
    const url = FETCH_INFO_CHATS;
    makeAuthenticatedGet(url)
      .then((response) => {
        console.log("chats", response);
        setChatId(response[0].sessionId);
        response[0].messages.map((msg: { text: string }) => {
          setChat((chat) => [...chat, msg.text]);
          return "";
        });
      })
      .catch((error) => {
        console.log("cannot fetch chats", error);
      });
  };
  */

  const initiateChat = () => {
    const userId = localStorage.getItem("userId") || "";
    const url = ASK_INFO_BOT;
    // console.log(url);
    const payload = {
      userId,
      message: "Hi",
    };
    // setChat((prevChat) => [...prevChat, "Hi"]);
    // setSendDisabled(true);
    makeAuthenticatedPost(url, JSON.stringify(payload))
      .then((response) => {
        console.log("resp", response);
        // setChat((prevChat) => [...prevChat, response]);
        setChat((prev) => [
          ...prev,
          {
            text: response,
            timestamp: new Date().toISOString(),
            sender: "bot",
          },
        ]);
        // setSendDisabled(false);
        // if (inputRef.current) {
        //   inputRef.current.focus();
        // }
      })
      .catch((error) => {
        console.error("Error sending promort:", error);
      });
  };

  const handleKeyDown = (event: any) => {

    // Identify the focusable elements in the chat box
    const focusableElements = document.querySelectorAll(
      'input, button, textarea, select, [tabindex]:not([tabindex="-1"])'
    );

    const focusableArray = Array.from(focusableElements) as HTMLElement[];
    const currentIndex = focusableArray.indexOf(document.activeElement as HTMLElement);

    if (event.key === "Tab") {
      // Prevent default tab behavior and implement custom logic if necessary
      event.preventDefault();
      const nextIndex = (currentIndex + 1) % focusableArray.length;
      focusableArray[nextIndex].focus();
    }
    // Handle other key events if needed
  };

  const sendChatMessage = async (messageText: string) => {
    try {
      const token = localStorage.getItem('token');

      const response = await fetch(ASK_INFO_BOT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ message: messageText, uuid, stream: true })
      });

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let isFirstChunk = true;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);

        if (isFirstChunk) {
          setIsStreaming(true);
          setChat((prev) => [...prev, {
            text: chunk,
            timestamp: new Date().toISOString(),
            sender: "bot",
          }]);
          setSendDisabled(false);
          isFirstChunk = false;
        } else {
          setChat((prev) => {
            const updated = [...prev];
            updated[updated.length - 1].text += chunk;
            return updated;
          });
        }
      }

      setIsStreaming(false);
      if (inputRef.current) {
        inputRef.current.focus();
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      setSendDisabled(false);
    }
  };

  useEffect(() => {
    // Auth check first
    if (
      localStorage.getItem("token") === null ||
      localStorage.getItem("token") === undefined
    ) {
      navigate("/login");
      return;
    }

    document.title = "Information Access - Nclude Portal";

    setChat([{
      text: "Hey there! I'm here to help you find information and resources. What would you like to know?",
      timestamp: new Date().toISOString(),
      sender: "bot",
    }]);
  }, []);


  useEffect(() => {
    if (sendDisabled === true) {
      const id = setInterval(() => {
        setMessage((prevMessage) =>
          prevMessage === "Working on it"
            ? "still working on it"
            : "Working on it"
        );
      }, 3000); //
    }
    // Set an interval to update the message every few seconds

    // Save the interval ID so we can clear it later
    // setIntervalId(id);

    // Clean up the interval on component unmount
    return () => {
      // clearInterval(id);
    };
  }, [sendDisabled]);

  const liveRegionRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (chat.length > 0) {
      const latestOwner = chat.length % 2 === 0 ? "you" : "bot";
      const latestMessage = chat[chat.length - 1];
      if (liveRegionRef.current) {
        liveRegionRef.current.textContent = `${latestOwner} , ${latestMessage}`;
      }
    }

    // Scroll to bottom after a short delay to ensure DOM is updated
    setTimeout(scrollToBottom, 100);
  }, [chat]);

  useEffect(() => {
    // Set focus on the main content when the route changes
    if (mainRef.current) {
      mainRef.current.focus();
    }
  }, [location]);

  //window size
  const windowWidth = useWindowWidth();
  const isMobile = windowWidth < 769;

  // if (!socket) {
  //   return <div>Loading...</div>;
  // }

  return (
    <div className="containerr">
      {!isMobile && <Header />}
      <div className="page-container">
        <SideBar activePage="Chatbot" />
        <div className="doc-container" role="main" tabIndex={-1}>
          <section aria-labelledby="information-access-heading">
            <h1
              className="display-title"
              ref={mainRef}
              tabIndex={-1}
            >
              Information Access
            </h1>
            {
              <div className="chat-box">
                <div className="chat-window-container">
                  <div
                    tabIndex={0} // Use camelCase for tabIndex
                    role="region"
                    aria-label="Chat window"
                    className="chat-window" ref={scrollableDivRef}>
                    {chat.length === 0 ? (
                      <BouncingDotsLoader />
                    ) : (
                      <>
                        <Chat chat={chat} isStreaming={isStreaming} />
                        <div
                          ref={liveRegionRef}
                          aria-live="assertive"
                          role="alert"
                          className="visually-hidden"
                        ></div>
                      </>
                    )}
                  </div>
                </div>
                <div
                  className="loader-cont"
                  aria-live="polite"
                  aria-atomic="true"
                  role="status"
                >
                  {sendDisabled && <BouncingDotsLoader />}
                  {sendDisabled && (
                    <div
                      aria-live="polite"
                      aria-atomic="true"
                      className="visually-hidden"
                    // role="alert"
                    >
                      {message}
                    </div>
                  )}
                </div>
                <form className="chat-input-form">
                  <div className="chat-input">
                    <input
                      ref={inputRef}
                      type="text"
                      placeholder="Start your chat here..."
                      onChange={handleInputChange}
                      value={prompt}
                      onKeyDown={handleKeyDown}
                      aria-label="Type your message here"
                      className="chatbot-input"
                    />
                    <button
                      onClick={handlePromptSubmit}
                      disabled={sendDisabled || prompt === ""}
                      type="submit"
                      aria-label="Send message"
                    >
                      <img src={send} alt="submit-query" />
                    </button>
                  </div>
                </form>
                {/* <div className="history">
              <a
                data-bs-toggle="collapse"
                href="#collapseExample"
                role="button"
                aria-expanded="false"
                aria-controls="collapseExample"
              >
                History
                <img src="/assets/down-tick.svg" alt="" />
              </a>
              <div className="collapse" id="collapseExample">
                <div className="card card-body">
                  <p>history</p>
                </div>
              </div>
            </div> */}
              </div>
            }
          </section>
        </div>
      </div>
    </div>
  );
}

export default InfoAccess;
