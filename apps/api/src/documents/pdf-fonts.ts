/**
 * pdfkit loads its built-in fonts through package-internal imports ('#standard-fonts/Helvetica').
 * Vercel's file tracer does not follow those, so the font data was left out of the deployment and every
 * PDF failed with "Cannot find module .../standard-fonts/Helvetica.cjs". Loading the same files through
 * their public paths here makes the tracer copy them. Add a line if a PDF starts using another font.
 */
import 'pdfkit/standard-fonts/Helvetica';
import 'pdfkit/standard-fonts/HelveticaBold';
