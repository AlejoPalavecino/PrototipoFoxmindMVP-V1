// D6 of the 2026-11-26 audit: the production academic handler takes the services grouped by capability. Transport tests
// that pass one flat object of operations group it here, so the production composition carries no fixture branch.
export function academicServices(input) {
  return 'catalog' in input ? input : {
    catalog: input, plan: input, library: input, wall: input,
    authoring: input, attempts: input, review: input, notifications: input,
  };
}
export function flatAcademicHandler(create) {
  return (input, options) => create(academicServices(input), options);
}
