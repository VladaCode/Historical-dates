import {
  type CSSProperties,
  type FC,
  useEffect,
  useId,
  useRef,
  useState
} from 'react';
import { gsap } from 'gsap';
import { Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { HistoricalPeriod } from './types';
import 'swiper/css';
import './HistoricalDatesBlock.scss';

const MIN_PERIODS = 2;
const MAX_PERIODS = 6;
const ACTIVE_ANCHOR_ANGLE = -60;

type HistoricalDatesBlockProps = {
  title: string;
  periods: HistoricalPeriod[];
  initialPeriodId?: number;
  className?: string;
};

type AnimatedRange = {
  start: number;
  end: number;
};

type ArrowIconProps = {
  direction: 'left' | 'right';
};

function getInitialIndex(periods: HistoricalPeriod[], initialPeriodId?: number): number {
  if (!periods.length) {
    return 0;
  }

  if (initialPeriodId === undefined) {
    return 0;
  }

  const foundIndex = periods.findIndex((period) => period.id === initialPeriodId);

  if (foundIndex < 0) {
    return 0;
  }

  return foundIndex;
}

function wrapIndex(index: number, length: number): number {
  return ((index % length) + length) % length;
}

function formatCounter(value: number): string {
  return String(value).padStart(2, '0');
}

const ArrowIcon: FC<ArrowIconProps> = ({ direction }) => {
  const isRight = direction === 'right';

  return (
    <svg
      className="dates-block__arrow"
      width="10"
      height="14"
      viewBox="0 0 10 14"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d={isRight ? 'M1 1L7 7L1 13' : 'M9 1L3 7L9 13'}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const HistoricalDatesBlock: FC<HistoricalDatesBlockProps> = ({
  periods,
  title,
  initialPeriodId,
  className
}) => {
  const safePeriods = periods.slice(0, MAX_PERIODS);
  const startIndex = getInitialIndex(safePeriods, initialPeriodId);

  const [activeIndex, setActiveIndex] = useState(startIndex);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const activePeriod = safePeriods[activeIndex] ?? safePeriods[0];

  const [displayRange, setDisplayRange] = useState<AnimatedRange>(() => {
    return {
      start: activePeriod?.startYear ?? 0,
      end: activePeriod?.endYear ?? 0
    };
  });

  const rangeRef = useRef<AnimatedRange>(displayRange);
  const rootRef = useRef<HTMLElement>(null);
  const eventsRef = useRef<HTMLDivElement>(null);
  const firstRangeRenderRef = useRef(true);
  const firstRotationRenderRef = useRef(true);
  const initialRotationRef = useRef<number | null>(null);

  const componentUid = useId().replace(/:/g, '');
  const sliderPrevId = `dates-events-prev-${componentUid}`;
  const sliderNextId = `dates-events-next-${componentUid}`;

  const periodCount = safePeriods.length;
  const step = periodCount > 0 ? 360 / periodCount : 0;
  const rotationTarget = -(activeIndex * step);

  if (initialRotationRef.current === null) {
    initialRotationRef.current = -(startIndex * step);
  }

  const rootStyle: CSSProperties = {
    '--circle-rotation': `${initialRotationRef.current ?? 0}deg`,
    '--circle-rotation-inverse': `${-(initialRotationRef.current ?? 0)}deg`
  } as CSSProperties;

  useEffect(() => {
    if (!periodCount) {
      return;
    }

    setActiveIndex((prevIndex) => {
      if (initialPeriodId !== undefined) {
        return getInitialIndex(safePeriods, initialPeriodId);
      }

      return wrapIndex(prevIndex, periodCount);
    });
  }, [initialPeriodId, periods, periodCount]);

  useEffect(() => {
    if (!activePeriod) {
      return;
    }

    const targetRange = {
      start: activePeriod.startYear,
      end: activePeriod.endYear
    };

    if (firstRangeRenderRef.current) {
      firstRangeRenderRef.current = false;
      rangeRef.current = targetRange;
      setDisplayRange(targetRange);
      setIsTransitioning(false);
      return;
    }

    const animatedRange: AnimatedRange = {
      ...rangeRef.current
    };

    const tween = gsap.to(animatedRange, {
      start: targetRange.start,
      end: targetRange.end,
      duration: 0.85,
      ease: 'power2.inOut',
      onUpdate: () => {
        const nextRange = {
          start: Math.round(animatedRange.start),
          end: Math.round(animatedRange.end)
        };

        rangeRef.current = nextRange;
        setDisplayRange(nextRange);
      },
      onComplete: () => {
        rangeRef.current = targetRange;
        setDisplayRange(targetRange);
        setIsTransitioning(false);
      }
    });

    return () => {
      tween.kill();
    };
  }, [activePeriod?.id]);

  useEffect(() => {
    if (!rootRef.current || !periodCount) {
      return;
    }

    if (firstRotationRenderRef.current) {
      firstRotationRenderRef.current = false;
      gsap.set(rootRef.current, {
        '--circle-rotation': `${rotationTarget}deg`,
        '--circle-rotation-inverse': `${-rotationTarget}deg`
      });
      return;
    }

    const tween = gsap.to(rootRef.current, {
      '--circle-rotation': `${rotationTarget}deg`,
      '--circle-rotation-inverse': `${-rotationTarget}deg`,
      duration: 0.9,
      ease: 'power2.inOut'
    });

    return () => {
      tween.kill();
    };
  }, [periodCount, rotationTarget]);

  useEffect(() => {
    if (!eventsRef.current || !activePeriod) {
      return;
    }

    const tween = gsap.fromTo(
      eventsRef.current,
      {
        autoAlpha: 0,
        y: 18
      },
      {
        autoAlpha: 1,
        y: 0,
        duration: 0.45,
        ease: 'power2.out',
        delay: 0.12
      }
    );

    return () => {
      tween.kill();
    };
  }, [activePeriod?.id]);

  function changePeriod(nextIndex: number): void {
    if (!periodCount) {
      return;
    }

    const normalizedIndex = wrapIndex(nextIndex, periodCount);

    if (normalizedIndex === activeIndex) {
      return;
    }

    setHoveredIndex(null);
    setIsTransitioning(true);
    setActiveIndex(normalizedIndex);
  }

  if (periodCount < MIN_PERIODS || !activePeriod) {
    return (
      <section className="dates-block dates-block--empty">
        <p className="dates-block__empty-text">Добавьте от 2 до 6 временных отрезков.</p>
      </section>
    );
  }

  const classes = ['dates-block', className, isTransitioning ? 'is-transitioning' : '']
    .filter(Boolean)
    .join(' ');

  return (
    <section className={classes} ref={rootRef} style={rootStyle}>
      <h2 className="dates-block__title">{title}</h2>

      <div className="dates-block__years" aria-live="polite">
        <span className="dates-block__year dates-block__year--start">{displayRange.start}</span>
        <span className="dates-block__year dates-block__year--end">{displayRange.end}</span>
      </div>

      <div className="dates-block__circle" aria-hidden="true">
        <div className="dates-block__points">
          {safePeriods.map((period, index) => {
            const angle = ACTIVE_ANCHOR_ANGLE + index * step;
            const radians = (angle * Math.PI) / 180;
            const x = 50 + Math.cos(radians) * 50;
            const y = 50 + Math.sin(radians) * 50;

            const isActive = index === activeIndex;
            const isExpanded = isActive || hoveredIndex === index;

            return (
              <button
                key={period.id}
                className={[
                  'dates-block__point',
                  isActive ? 'is-active' : '',
                  isExpanded ? 'is-expanded' : ''
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{
                  left: `${x}%`,
                  top: `${y}%`
                }}
                onClick={() => changePeriod(index)}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                aria-label={`Период ${index + 1}: ${period.title}, ${period.startYear}-${period.endYear}`}
                type="button"
              >
                <span className="dates-block__point-body">
                  <span className="dates-block__point-index">{index + 1}</span>
                </span>
                {isActive ? <span className="dates-block__point-label">{period.title}</span> : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="dates-block__period-controls">
        <span className="dates-block__period-counter">
          {formatCounter(activeIndex + 1)}/{formatCounter(periodCount)}
        </span>
        <div className="dates-block__period-actions">
          <button
            className="dates-block__period-button"
            onClick={() => changePeriod(activeIndex - 1)}
            aria-label="Предыдущий временной отрезок"
            type="button"
          >
            <ArrowIcon direction="left" />
          </button>
          <button
            className="dates-block__period-button"
            onClick={() => changePeriod(activeIndex + 1)}
            aria-label="Следующий временной отрезок"
            type="button"
          >
            <ArrowIcon direction="right" />
          </button>
        </div>
      </div>

      <div className="dates-block__events" ref={eventsRef}>
        <button
          id={sliderPrevId}
          className="dates-block__events-button dates-block__events-button--prev"
          aria-label="Показать предыдущие события"
          type="button"
        >
          <ArrowIcon direction="left" />
        </button>

        <Swiper
          key={activePeriod.id}
          className="dates-block__events-swiper"
          modules={[Navigation]}
          speed={650}
          slidesPerView={4}
          spaceBetween={56}
          navigation={{
            prevEl: `#${sliderPrevId}`,
            nextEl: `#${sliderNextId}`,
            disabledClass: 'is-disabled'
          }}
          breakpoints={{
            0: {
              slidesPerView: 2,
              spaceBetween: 16
            },
            480: {
              slidesPerView: 2.4,
              spaceBetween: 24
            },
            760: {
              slidesPerView: 2.6,
              spaceBetween: 30
            },
            1080: {
              slidesPerView: 3.3,
              spaceBetween: 44
            },
            1440: {
              slidesPerView: 4,
              spaceBetween: 56
            }
          }}
        >
          {activePeriod.events.map((event) => (
            <SwiperSlide key={`${activePeriod.id}-${event.year}-${event.description}`}>
              <article className="dates-block__event-card">
                <h3 className="dates-block__event-year">{event.year}</h3>
                <p className="dates-block__event-description">{event.description}</p>
              </article>
            </SwiperSlide>
          ))}
        </Swiper>

        <button
          id={sliderNextId}
          className="dates-block__events-button dates-block__events-button--next"
          aria-label="Показать следующие события"
          type="button"
        >
          <ArrowIcon direction="right" />
        </button>
      </div>

      <div className="dates-block__mobile-pagination" aria-label="Выбор периода">
        {safePeriods.map((period, index) => {
          const isActive = index === activeIndex;

          return (
            <button
              key={period.id}
              className={`dates-block__mobile-dot ${isActive ? 'is-active' : ''}`}
              onClick={() => changePeriod(index)}
              type="button"
              aria-label={`Перейти к периоду ${index + 1}`}
            />
          );
        })}
      </div>
    </section>
  );
};
