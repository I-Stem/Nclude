import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { BsImages, BsSend } from "react-icons/bs";
import { BiLogOut, BiUser, BiBot } from "react-icons/bi";
import { HiOutlineSparkles } from "react-icons/hi2";
import { useSecrets } from "../../components/contexts/secret";
import Header from "../../components/Header";
import SideBar from "../../components/Sidebar";
import useWindowWidth from "../../utils/windowWidth";

function BrowserAgent() {
    const { secret } = useSecrets();
    const [messages, setMessages] = useState([
        { id: Date.now(), text: "Hello! I'm your personal AI assistant.\n\nI can help you find and apply for jobs on Naukri, book rides with Ola, reserve travel tickets through Redbus, or order food from Swiggy — all in just a few seconds.\n\nJust tell me what you need, and I'll take care of it for you — quickly, easily, and while you're on the move.", sender: "other" },
    ]);
    const [newMessage, setNewMessage] = useState("");
    const [showImages, setShowImages] = useState(true);
    const socket = useRef(null);
    const hasConnected = useRef(false);
    const [isConnected, setIsConnected] = useState(false);
    const [isInputEnabled, setIsInputEnabled] = useState(false);
    const [chatState, setChatState] = useState("initial");
    const wsUrl = process.env.REACT_APP_WS_URL;
    const chatContainerRef = useRef(null);
    const inputRef = useRef(null);
    const navigate = useNavigate();
    const location = useLocation();
    const [isButtonDisplayed, setIsButtonDisplayed] = useState(false);
    const cookieCheckIntervalRef = useRef(null);
    const mainRef = useRef(null);
    const windowWidth = useWindowWidth();
    const isMobile = windowWidth < 769;

    useEffect(() => {
        if (
            localStorage.getItem("token") === null ||
            localStorage.getItem("token") === undefined
        ) {
            navigate("/login");
        }
        document.title = "Browser Agent - I-Stem Library";
    }, [navigate]);

    useEffect(() => {
        // Set focus on the main content when the route changes
        if (mainRef.current) {
            mainRef.current.focus();
        }
    }, [location]);

    useEffect(() => {
        if (hasConnected.current) return;
        hasConnected.current = true;

        const userId = localStorage.getItem("userId");
        socket.current = new WebSocket(`${wsUrl}/ws/chat/${userId}`);

        socket.current.onopen = () => {
            console.log("Connected to chat!");
            setIsConnected(true);
            setIsInputEnabled(true);
            setChatState("initial");
        };

        socket.current.onmessage = (event) => {
            const data = JSON.parse(event.data);

            if (data.type === "status") {
                switch (data.status) {
                    case "processing":
                        setIsInputEnabled(false);
                        setChatState("processing");
                        break;
                    case "ready":
                        setIsInputEnabled(true);
                        setChatState("end_turn");
                        break;
                    default:
                        break;
                }
            } else if (data.type === "message") {
                setMessages((prev) => [
                    ...prev,
                    { id: Date.now(), text: data.content, sender: "other" },
                ]);
            } else if (data.type === "image") {
                setMessages((prev) => [
                    ...prev,
                    {
                        id: Date.now(),
                        text: data.content,
                        sender: "other",
                        isImage: true,
                    },
                ]);
            } else if (data.type === "cookie-action") {
                if (data.content === "get-linkedin-cookies") {
                    handleCookieExtraction({
                        domainName: "LinkedIn",
                        domains: ["www.linkedin.com", ".linkedin.com"],
                        cookieName: "li_at",
                        successMessage:
                            "Successfully logged into your LinkedIn account.",
                        buttonText: "Open LinkedIn",
                        buttonLink: "https://www.linkedin.com",
                        socketMessageType: "linkedin-cookies",
                    });
                } else if (data.content === "get-naukri-cookies") {
                    handleCookieExtraction({
                        domainName: "Naukri",
                        domains: ["www.naukri.com", ".naukri.com"],
                        cookieName: "nauk_at",
                        successMessage:
                            "Successfully logged into your Naukri account.",
                        buttonText: "Open Naukri",
                        buttonLink: "https://www.naukri.com",
                        socketMessageType: "naukri-cookies",
                    });
                } else if (data.content === "get-swiggy-cookies") {
                    handleCookieExtraction({
                        domainName: "Swiggy",
                        domains: ["www.swiggy.com", ".swiggy.com"],
                        cookieName: "_is_logged_in",
                        successMessage:
                            "Successfully logged into your Swiggy account.",
                        buttonText: "Open Swiggy",
                        buttonLink: "https://www.swiggy.com",
                        socketMessageType: "swiggy-cookies",
                    });
                } else if (data.content === "get-uber-cookies") {
                    handleCookieExtraction({
                        domainName: "Uber",
                        domains: ["m.uber.com", ".uber.com", "www.uber.com"],
                        cookieName: "_ua",
                        successMessage:
                            "Successfully logged into your Uber account.",
                        buttonText: "Open Uber",
                        buttonLink: "https://www.uber.com",
                        socketMessageType: "uber-cookies",
                    });
                } else if (data.content === "get-1mg-cookies") {
                    handleCookieExtraction({
                        domainName: "1mg",
                        domains: [".1mg.com", "www.1mg.com"],
                        cookieName: "VISITOR-ID",
                        successMessage:
                            "Successfully logged into your 1mg account.",
                        buttonText: "Open 1mg",
                        buttonLink: "https://www.1mg.com",
                        socketMessageType: "1mg-cookies",
                    });
                }
            }
        };

        socket.current.onclose = (event) => {
            console.log("Disconnected from chat", event);
            setIsConnected(false);
            setIsInputEnabled(false);
            setChatState("initial");
            hasConnected.current = false;
        };

        return () => {
            if (
                socket.current &&
                socket.current.readyState === WebSocket.OPEN
            ) {
                socket.current.close();
                setIsConnected(false);
                hasConnected.current = false;
            }
        };
    }, [wsUrl]);

    const handleCookieExtraction = ({
        domainName,
        domains,
        cookieName,
        successMessage,
        buttonText,
        buttonLink,
        socketMessageType,
    }) => {
        const extensionId = process.env.REACT_APP_EXTENSION_ID;

        const checkCookies = () => {
            if (window.chrome?.runtime) {
                window.chrome.runtime.sendMessage(
                    extensionId,
                    { action: "fetchCookies", domains },
                    (response) => {
                        if (window.chrome.runtime.lastError) {
                            console.error(
                                `Error fetching cookies for ${domainName}:`,
                                window.chrome.runtime.lastError.message
                            );
                        } else if (response && response.cookies) {
                            const requiredCookie = response.cookies.find(
                                (cookie) => cookie.name === cookieName
                            );

                            if (requiredCookie) {

                                if (
                                    socket.current &&
                                    socket.current.readyState === WebSocket.OPEN
                                ) {
                                    socket.current.send(
                                        JSON.stringify({
                                            type: socketMessageType,
                                            text: response.cookies,
                                        })
                                    );
                                }

                                setMessages((prev) => [
                                    ...prev.filter((msg) => !msg.isButton),
                                    {
                                        id: Date.now(),
                                        text: successMessage,
                                        sender: "other",
                                    },
                                ]);
                                setIsButtonDisplayed(false);
                                if (cookieCheckIntervalRef.current) {
                                    clearInterval(
                                        cookieCheckIntervalRef.current
                                    );
                                    cookieCheckIntervalRef.current = null;
                                }
                            } else if (!isButtonDisplayed) {
                                console.log(
                                    `Required cookies missing for ${domainName}. Sending button to user.`
                                );
                                setMessages((prev) => [
                                    ...prev.filter((msg) => !msg.isButton),
                                    {
                                        id: Date.now(),
                                        text: `To complete the task, I need access to your ${domainName} account. Please click the button below to open ${domainName} and log in to your account.`,
                                        sender: "other",
                                        isButton: true,
                                        buttonText,
                                        buttonLink,
                                    },
                                ]);
                                setIsButtonDisplayed(true);
                            }
                        }
                    }
                );
            } else {
                console.error("Chrome runtime API not available.");
            }
        };

        // Perform initial check
        checkCookies();

        // Start polling every 5 seconds if not already polling
        if (!cookieCheckIntervalRef.current) {
            cookieCheckIntervalRef.current = setInterval(checkCookies, 5000);
        }

        // Update the socket onclose handler to clear the interval
        const originalOnClose = socket.current?.onclose;
        if (socket.current) {
            socket.current.onclose = (event) => {
                if (cookieCheckIntervalRef.current) {
                    clearInterval(cookieCheckIntervalRef.current);
                    cookieCheckIntervalRef.current = null;
                }
                if (originalOnClose) {
                    originalOnClose(event);
                }
            };
        }
    };

    // Clean up interval on component unmount
    useEffect(() => {
        return () => {
            if (cookieCheckIntervalRef.current) {
                clearInterval(cookieCheckIntervalRef.current);
                cookieCheckIntervalRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop =
                chatContainerRef.current.scrollHeight;
        }
    }, [messages]);

    useEffect(() => {
        if (isInputEnabled && inputRef.current) {
            inputRef.current.focus();
        }
    }, [isInputEnabled]);

    const handleSendMessage = () => {
        if (
            newMessage.trim() &&
            socket.current?.readyState === WebSocket.OPEN
        ) {
            setMessages((prev) => [
                ...prev,
                { id: Date.now(), text: newMessage, sender: "user" },
            ]);

            socket.current.send(
                JSON.stringify({
                    text: newMessage,
                    type: chatState === "initial" ? "initial" : "continuation",
                })
            );

            setNewMessage("");

            if (chatState === "initial") {
                setIsInputEnabled(false);
            }
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            handleSendMessage();
        }
    };

    const toggleImageMessages = () => {
        setShowImages((prevState) => !prevState);
    };

    return (
        <div className="flex flex-col h-screen bg-white">
            {/* Header */}
            <motion.div 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center justify-between p-4 bg-white border-b border-gray-300 shadow-sm"
            >
                <div className="flex items-center space-x-3">
                    <div className="relative">
                        <div className="w-10 h-10 bg-black rounded-full flex items-center justify-center">
                            <HiOutlineSparkles className="w-5 h-5 text-white" />
                        </div>
                        {isConnected && (
                            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-black rounded-full border-2 border-gray-200 animate-pulse"></div>
                        )}
                    </div>
                    <div>
                        <h1 className="text-lg font-semibold text-black">I-Stem Assistant</h1>
                        <p className="text-sm text-gray-600">
                            {isConnected ? "Online" : "Connecting..."}
                        </p>
                    </div>
                </div>
                <div className="flex items-center space-x-3">
                    <motion.button
                        onClick={toggleImageMessages}
                        className={`
                            flex items-center gap-2 px-4 py-2 rounded-lg border
                            ${showImages
                                ? "bg-black text-white border-gray-300"
                                : "bg-white text-black border-gray-300"
                            }
                            hover:bg-black hover:text-white
                            transition-all duration-200
                        `}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        title={showImages ? "Hide images" : "Show images"}
                    >
                        <BsImages className="w-4 h-4" />
                        <span className="text-sm font-medium">
                            {showImages ? "Hide Images" : "Show Images"}
                        </span>
                    </motion.button>
                </div>
            </motion.div>

            {/* Main Chat Area */}
            <div
                ref={chatContainerRef}
                className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth"
            >
                <AnimatePresence>
                    {messages.map(
                        (message) =>
                            !(message.isImage && !showImages) && (
                                <motion.div
                                    initial={{ opacity: 0, y: 20, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -20, scale: 0.95 }}
                                    transition={{ duration: 0.4, ease: "easeOut" }}
                                    key={message.id}
                                    className={`flex items-start gap-3 ${message.sender === "user"
                                        ? "justify-end"
                                        : "justify-start"
                                        }`}
                                >
                                    {/* Avatar for bot messages */}
                                    {message.sender === "other" && (
                                        <motion.div 
                                            initial={{ scale: 0 }}
                                            animate={{ scale: 1 }}
                                            transition={{ delay: 0.2 }}
                                            className="w-8 h-8 bg-black rounded-full flex items-center justify-center flex-shrink-0 mt-1"
                                        >
                                            <BiBot className="w-4 h-4 text-white" />
                                        </motion.div>
                                    )}

                                    <div
                                        className={`
                                        max-w-md rounded-2xl shadow-sm
                                        ${message.sender === "user"
                                                ? "bg-black text-white ml-auto"
                                                : "bg-white text-black border border-gray-300"
                                            }
                                        ${message.isImage ? "p-2" : "px-4 py-3"}
                                        transform transition-all duration-300
                                        hover:shadow-md hover:scale-[1.01]
                                    `}
                                    >
                                        {message.isButton ? (
                                            <div className="space-y-3">
                                                <p className="text-sm leading-relaxed">
                                                    {message.text}
                                                </p>
                                                <motion.button
                                                    onClick={() =>
                                                        window.open(
                                                            message.buttonLink,
                                                            "_blank"
                                                        )
                                                    }
                                                    className="w-full px-4 py-2 bg-black border border-gray-300
                                                         text-white rounded-lg hover:bg-white hover:text-black
                                                         transition-all duration-200 font-medium
                                                         focus:outline-none focus:ring-2 focus:ring-gray-400
                                                         focus:ring-offset-2
                                                         shadow-sm hover:shadow-md"
                                                    whileHover={{ scale: 1.02 }}
                                                    whileTap={{ scale: 0.98 }}
                                                >
                                                    {message.buttonText}
                                                </motion.button>
                                            </div>
                                        ) : message.isImage && showImages ? (
                                            <motion.img
                                                src={message.text}
                                                alt="Received Image"
                                                className="w-full h-auto rounded-lg"
                                                loading="lazy"
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                transition={{ duration: 0.5 }}
                                            />
                                        ) : (
                                            <div className="space-y-2">
                                                <div className="text-sm leading-relaxed">
                                                    {message.text.split('\n').map((line, index) => (
                                                        <div key={index} className={index > 0 ? 'mt-2' : ''}>
                                                            {line}
                                                        </div>
                                                    ))}
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs opacity-70">
                                                        {new Date(
                                                            message.id
                                                        ).toLocaleTimeString()}
                                                    </span>
                                                    {message.sender === "user" && (
                                                        <BiUser className="w-3 h-3 opacity-70" />
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Avatar for user messages */}
                                    {message.sender === "user" && (
                                        <motion.div 
                                            initial={{ scale: 0 }}
                                            animate={{ scale: 1 }}
                                            transition={{ delay: 0.2 }}
                                            className="w-8 h-8 bg-black rounded-full flex items-center justify-center flex-shrink-0 mt-1"
                                        >
                                            <BiUser className="w-4 h-4 text-white" />
                                        </motion.div>
                                    )}
                                </motion.div>
                            )
                    )}
                </AnimatePresence>

                {/* Typing indicator */}
                {chatState === "processing" && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="flex items-start gap-3"
                    >
                        <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center flex-shrink-0">
                            <BiBot className="w-4 h-4 text-white" />
                        </div>
                        <div className="bg-white rounded-2xl px-4 py-3 shadow-sm border border-gray-300">
                            <div className="flex items-center space-x-1">
                                <div className="flex space-x-1">
                                    <div className="w-2 h-2 bg-black rounded-full animate-bounce"></div>
                                    <div className="w-2 h-2 bg-black rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                                    <div className="w-2 h-2 bg-black rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                </div>
                                <span className="text-xs text-gray-600 ml-2">AI is thinking...</span>
                            </div>
                        </div>
                    </motion.div>
                )}
            </div>

            {/* Input and Actions */}
            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-white border-t border-gray-300"
            >
                <div className="flex items-end space-x-3 max-w-4xl mx-auto">
                    <div className="flex-1 relative">
                        <input
                            ref={inputRef}
                            type="text"
                            placeholder={
                                isInputEnabled
                                    ? "Type your message..."
                                    : "Please wait..."
                            }
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            onKeyDown={handleKeyDown}
                            className="w-full px-4 py-3 pr-12 bg-white
                                     text-black rounded-2xl
                                     placeholder-gray-500
                                     focus:outline-none focus:ring-2 focus:ring-gray-400
                                     disabled:opacity-50 disabled:cursor-not-allowed
                                     transition-all duration-200 shadow-sm
                                     border border-gray-300"
                            disabled={!isInputEnabled}
                        />
                        {newMessage.trim() && (
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                className="absolute right-2 top-1/2 transform -translate-y-1/2"
                            >
                                <span className="text-xs text-gray-500">
                                    {newMessage.length}
                                </span>
                            </motion.div>
                        )}
                    </div>
                    <motion.button
                        onClick={handleSendMessage}
                        disabled={!isInputEnabled || !newMessage.trim()}
                        className={`
                            p-3 rounded-2xl font-medium shadow-sm border
                            transition-all duration-200 flex items-center justify-center
                            ${isInputEnabled && newMessage.trim()
                                ? "bg-black hover:bg-white hover:text-black text-white border border-gray-300"
                                : "bg-gray-200 text-gray-400 border-gray-300 cursor-not-allowed"
                            }
                        `}
                        whileHover={isInputEnabled && newMessage.trim() ? { scale: 1.05 } : {}}
                        whileTap={isInputEnabled && newMessage.trim() ? { scale: 0.95 } : {}}
                    >
                        <BsSend className="w-5 h-5" />
                    </motion.button>
                </div>
            </motion.div>
        </div>
    );
}

export default BrowserAgent; 