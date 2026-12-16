const CART_BUTTON_ID = "cart-button";

/** On the button that opens the cart, so pictures know where to fly. */
export const cartButtonProps = { id: CART_BUTTON_ID };

const SIZE = 64;

/** Flies a small picture from a button to the cart. Decoration only: it may do nothing. */
export const flyToCart = (from: Element, imageUrl: string | null) => {
  const cart = document.getElementById(CART_BUTTON_ID);
  if (!cart || !imageUrl || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const start = from.getBoundingClientRect();
  const end = cart.getBoundingClientRect();
  const picture = new Image();
  picture.src = imageUrl;
  picture.alt = "";
  picture.className =
    "pointer-events-none fixed z-50 size-16 rounded-full object-cover shadow-soft";
  picture.style.left = `${start.left + (start.width - SIZE) / 2}px`;
  picture.style.top = `${start.top + (start.height - SIZE) / 2}px`;
  document.body.append(picture);

  const x = end.left + end.width / 2 - (start.left + start.width / 2);
  const y = end.top + end.height / 2 - (start.top + start.height / 2);
  const flight = picture.animate(
    [
      { transform: "scale(0.6)", opacity: 1 },
      { transform: "translateY(-20px)", opacity: 1, offset: 0.2, easing: "ease-in-out" },
      { transform: `translate(${x}px, ${y}px) scale(0.2)`, opacity: 0.4 },
    ],
    { duration: 800 },
  );
  const remove = () => picture.remove();
  flight.finished.then(remove, remove);
};
