interface PaymentBrand {
  name: string;
  src: string;
}

const PAYMENT_BRANDS: PaymentBrand[] = [
  { name: 'Visa', src: '/payments/visa.png' },
  { name: 'Mastercard', src: '/payments/mastercard.png' },
  { name: 'Djamo', src: '/payments/djamo.png' },
  { name: 'Wizall Money', src: '/payments/wizall.png' },
  { name: 'Wave', src: '/payments/wave.png' },
  { name: 'Orange Money', src: '/payments/orange-money.png' },
  { name: 'Ecobank', src: '/payments/ecobank.png' },
  { name: 'Coris Bank', src: '/payments/coris-bank.png' },
];

const PaymentBadges = () => {
  return (
    <div
      className="flex flex-wrap lg:flex-nowrap items-center justify-center lg:justify-end gap-1.5 sm:gap-2 max-w-full"
      aria-label="Moyens de paiement acceptés"
    >
      {PAYMENT_BRANDS.map((brand) => (
        <div
          key={brand.name}
          title={brand.name}
          className="h-7 sm:h-8 px-2 rounded-[5px] bg-white border border-charcoal/12 dark:border-white/20 inline-flex items-center justify-center shadow-2xs shrink-0"
        >
          <img
            src={brand.src}
            alt={brand.name}
            decoding="async"
            className="h-4 sm:h-5 w-auto object-contain select-none pointer-events-none"
          />
        </div>
      ))}
    </div>
  );
};

export default PaymentBadges;
