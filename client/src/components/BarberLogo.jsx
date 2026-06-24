/**
 * Минималистичная голова мужчины с усами и бородой.
 * Использует currentColor — цвет наследуется из CSS.
 * Размер задаётся через props size (default 36).
 */
export default function BarberLogo({ size = 36, color = 'currentColor' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Логотип барбершопа"
    >
      {/* Силуэт головы + волосы (один контур) */}
      <path
        d="M5 21C5 10 9.5 4 20 4C30.5 4 35 10 35 21L35 29C35 37.5 28.5 43 20 43C11.5 43 5 37.5 5 29Z"
        fill={color}
      />

      {/* Овал лица (белый) */}
      <ellipse cx="20" cy="26" rx="8.5" ry="10.5" fill="white" />

      {/* Глаза */}
      <circle cx="16.5" cy="22.5" r="1.4" fill={color} />
      <circle cx="23.5" cy="22.5" r="1.4" fill={color} />

      {/* Нос — маленький штрих */}
      <path
        d="M19 25L20 27L21 25"
        stroke={color}
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Усы — две округлые дуги */}
      <path
        d="M13.5 29C15 31.5 17.5 30.8 20 29.5C22.5 30.8 25 31.5 26.5 29"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />

      {/* Борода — контур вдоль подбородка */}
      <path
        d="M12 32C11 38 14.5 42.5 20 43C25.5 42.5 29 38 28 32"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />

      {/* Штрихи бороды на щеках */}
      <path
        d="M12.5 29.5L12 33"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M27.5 29.5L28 33"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
