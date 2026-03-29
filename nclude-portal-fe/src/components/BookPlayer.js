import React, { useRef, useState, useEffect } from 'react';
import axios from 'axios';
import { Accordion, Card, Button, Spinner } from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronDown, faChevronUp } from '@fortawesome/free-solid-svg-icons';
import './BookPlayer.css'
import { useSecrets } from './contexts/secret';
import { REACT_APP_SHRAVAN_BASE_URL } from '../utils/constants';



function BookPlayer({ book, userPhoneNumber }) {

  const audioRef = useRef(null);
  const [currentStream, setCurrentStream] = useState(null);
  const [selectedChapter, setSelectedChapter] = useState(null);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [topics, setTopics] = useState({});

  const [error, setError] = useState(null);

  const [activeKey, setActiveKey] = useState(null);

  const handleToggle = (key) => {
    setActiveKey(activeKey === key ? null : key);
    if (activeKey === null) {
      fetchTopics();
    }
  };

  const fetchTopics = async () => {
    setLoadingTopics(true);
    const bookName = book.bookAwsName;
    if (!topics[bookName]) { // Check if topics for this book have already been fetched
      try {
        const response = await axios.get(`${REACT_APP_SHRAVAN_BASE_URL}/getBookTopics/${bookName}`);
        setTopics((prev) => ({ ...prev, [bookName]: response.data })); // Store topics
        console.log(topics)
      } catch (error) {
        console.error('Error fetching topics:', error);
      }
    }
  };

  const handlePlay = async () => {
    try {
      const response = await axios.get(`${REACT_APP_SHRAVAN_BASE_URL}/play/${book.bookAwsName}/${userPhoneNumber}`, {
        responseType: 'blob'
      });
      const audioUrl = URL.createObjectURL(response.data);
      audioRef.current.src = audioUrl;

      // Wait for the audio to be ready before playing
      audioRef.current.oncanplaythrough = () => {
        audioRef.current.play().catch((error) => {
          console.error('Error attempting to play:', error);
        });
      };

      setCurrentStream(audioUrl);
    } catch (err) {
      setError(err.message);
    }

  };

  const handlePlayNext = async () => {
    try {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const response = await axios.get(`${REACT_APP_SHRAVAN_BASE_URL}/section/next/${book.bookAwsName}/${userPhoneNumber}`, {
        responseType: 'blob'
      });
      const audioUrl = URL.createObjectURL(response.data);
      audioRef.current.src = audioUrl;

      // Wait for the audio to be ready before playing
      audioRef.current.oncanplaythrough = () => {
        audioRef.current.play().catch((error) => {
          console.error('Error attempting to play:', error);
        });
      };

      setCurrentStream(audioUrl);
    } catch (err) {
      setError(err.message);
    }

  };


  const handlePlayPrev = async () => {
    try {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const response = await axios.get(`${REACT_APP_SHRAVAN_BASE_URL}/section/prev/${book.bookAwsName}/${userPhoneNumber}`, {
        responseType: 'blob'
      });
      const audioUrl = URL.createObjectURL(response.data);
      audioRef.current.src = audioUrl;

      // Wait for the audio to be ready before playing
      audioRef.current.oncanplaythrough = () => {
        audioRef.current.play().catch((error) => {
          console.error('Error attempting to play:', error);
        });
      };

      setCurrentStream(audioUrl);
    } catch (err) {
      setError(err.message);
    }

  };

  const handlePause = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
  };


  const handlePlayChapter = async (topicIndex) => {
    try {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const response = await axios.get(`${REACT_APP_SHRAVAN_BASE_URL}/section/play/${book.bookAwsName}/${topicIndex}/${userPhoneNumber}`, {
        responseType: 'blob'
      });
      const audioUrl = URL.createObjectURL(response.data);
      audioRef.current.src = audioUrl;
      if(response.headers['clip-begin']){
        const startTime = response.headers['clip-begin'].split('=')[1].replace('s','');
        audioRef.current.currentTime = startTime;
      }

      // Wait for the audio to be ready before playing
      audioRef.current.oncanplaythrough = () => {
        audioRef.current.play().catch((error) => {
          console.error('Error attempting to play:', error);
        });
      };

      setCurrentStream(audioUrl);
    } catch (err) {
      setError(err.message);
    }

  };

  return (
    <div className="row">
      <Accordion activeKey={activeKey}>
        <Accordion.Item eventKey="0">
          <Accordion.Header>
            <div className="d-flex justify-content-between w-100 align-items-center">
              <div className='d-flex flex-column flex-wrap'>
                <h3 aria-label={'Book: ' + book.bookName + ' by author ' + book.author} >{book.bookName} by {book.author}</h3>
                <audio ref={audioRef} src={currentStream} />
                <div className='d-flex flex-wrap'>
                  <Button className='mx-2' variant="primary" onClick={handlePlay} aria-label={'Play ' + book.bookName}>Play</Button>
                  <Button className='mx-2' variant="primary" onClick={handlePause} aria-label={'Pause ' + book.bookName}>Pause</Button>
                  <Button className='mx-2' variant="primary" onClick={handlePlayNext} aria-label={'Play next chapter of ' + book.bookName}>Play Next Chapter</Button>
                  <Button className='mx-2' variant="primary" onClick={handlePlayPrev} aria-label={'Play previous chapter of  ' + book.bookName}>Play Previous Chapter</Button>
                </div>
              </div>
              <Button variant="link" onClick={() => handleToggle('0')} style={{ padding: '0' }}>
                <FontAwesomeIcon icon={activeKey === '0' ? faChevronUp : faChevronDown} />
              </Button>
            </div>
          </Accordion.Header>
          <Accordion.Body>
            {topics[book.bookAwsName] && (
              <ul className="list-unstyled">
                {topics[book.bookAwsName].map((chapter) => (
                  <li key={chapter.index} className='d-flex justify-content-start align-items-center mb-2'>
                    <Button className='mx-3' variant="primary" aria-label={'Play '+ chapter.type + ' ' + chapter.content} onClick={()=>{
                      handlePlayChapter(chapter.index)
                    }}>Play</Button>
                    <span>{chapter.type.toUpperCase()}: {chapter.content}</span>
                  </li>
                ))}
              </ul>
            )}
          </Accordion.Body>
        </Accordion.Item>
      </Accordion>
      {error && <p style={{ color: 'red' }}>Error: {error}</p>}
    </div>
  );
}

export default BookPlayer;
