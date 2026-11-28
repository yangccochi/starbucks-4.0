// Demo prices and portion sizes; stock units must match before an add-on is offered.
export const LAB_EXTRAS = [
  ...['vanilla_syrup','hazelnut_syrup','caramel_syrup','peach_syrup','mocha_sauce'].map(id=>({id,price:500,amount:10,unit:'ml'})),
  ...['whipped_cream','chocolate_chips'].map(id=>({id,price:500,amount:15,unit:'g'})),
  {id:'caramel_drizzle',price:500,amount:10,unit:'ml'}
];
