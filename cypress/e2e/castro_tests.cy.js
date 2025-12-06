/// <reference types="cypress" />
// --- פונקציית עזר להמרת נתונים לפורמט CSV (לצורך Excel) ---
const convertToCSV = (data) => {
    if (data.length === 0) return '';
    
    // כותרות (שמות המפתחות באובייקט)
    const headers = Object.keys(data[0]).join(',');
    
    // שורות הנתונים
    const rows = data.map(obj => 
        Object.values(obj).map(val => 
            `"${String(val).replace(/"/g, '""')}"` // מטפלים בגרשיים ושומרים תאימות לאקסל
        ).join(',')
    );
    
    // מחזיר כותרות + נתונים
    return headers + '\n' + rows.join('\n');
};
// -----------------------------------------------------------
describe('🛍️ Castro – בדיקות סוף-סוף על עגלה ויצירת קשר', () => {

  // ======================================================
  //  BEFORE EACH – כניסה בטוחה וברורה לדף הבית
  // ======================================================
  beforeEach(() => {
    cy.viewport(1280, 900);

    cy.visit('https://www.castro.com/', {
      failOnStatusCode: false,

      // הפתרון שמעקף את load event התקול של קסטרו
      onBeforeLoad: () => {},
      onLoad: () => {}
    });

    cy.wait(3000);
  });

  // ======================================================
  //  סגירת קופצי cookies ומודאלים
  // ======================================================
  const clearPopups = () => {
    cy.get('body').then($body => {

      // Cookie banner
      if ($body.find('#onetrust-consent-sdk').length > 0) {
        cy.get('#onetrust-reject-all-handler')
          .click({ force: true }).wait(800);
      }

      // מודאלים כלליים
      if ($body.find('.modal').length > 0) {
        cy.get('.modal .action-close, .modal .close')
          .click({ force: true }).wait(800);
      }
    });
  };

  // ======================================================
  // המתנה ל-loader
  // ======================================================
  const waitForLoader = () => {
    cy.get('.idus_loader_page.active', { timeout: 25000 })
      .should('not.exist');
  };

  // ======================================================
  //  פתיחת קטגוריה
  // ======================================================
  const openCategory = (categoryName) => {

    if (categoryName === 'נשים') {
      cy.visit('https://www.castro.com/%D7%A1%D7%99%D7%99%D7%9C/%D7%A0%D7%A9%D7%99%D7%9D', {
        failOnStatusCode: false,
        onBeforeLoad: () => {},
        onLoad: () => {}
      });
    }

    else if (categoryName === 'גברים') {
      cy.visit('https://www.castro.com/%D7%A1%D7%99%D7%99%D7%9C/%D7%92%D7%91%D7%A8%D7%99%D7%9D', {
        failOnStatusCode: false,
        onBeforeLoad: () => {},
        onLoad: () => {}
      });
    }

    else if (categoryName === 'ילדים') {
      cy.visit('https://www.castro.com/%D7%A1%D7%99%D7%99%D7%9C/%D7%99%D7%9C%D7%93%D7%99%D7%9D?promo_name=_%D7%A1%D7%99%D7%99%D7%9C_%D7%99%D7%9C%D7%93%D7%99%D7%9D&promo_id=17&promo_position=boy', {
        failOnStatusCode: false,
        onBeforeLoad: () => {},
        onLoad: () => {}
      });
    }

    cy.wait(2500);
    clearPopups();
    cy.wait(1200);
  };

  // ======================================================
  //  בחירת מוצר
  // ======================================================
  const pickProduct = (productIndex) => {

    cy.get('body').then($body => {

      // QUICKVIEW (נשים/גברים)
      if ($body.find('a.product_quickview.product-quickview-trigger').length > 0) {

        cy.get('a.product_quickview.product-quickview-trigger', { timeout: 20000 })
          .eq(productIndex)
          .scrollIntoView({ block: 'center' })
          .click({ force: true });

      } else {

        // ילדים
        cy.get('.product-item-photo a', { timeout: 20000 })
          .eq(productIndex)
          .scrollIntoView({ block: 'center' })
          .click({ force: true });
      }
    });

    cy.wait(2500);
  };

  // ======================================================
  // בחירת מידה והוספה לעגלה
  // ======================================================
const chooseSizeAndAddToCart = () => {

    waitForLoader();
    cy.wait(1000); // ⏳ המתנה קצרה לוודא שה-QuickView נטען במלואו

    // 🎯 מנסים למצוא מידות זמינות. אם לא יימצאו, ה-cy.get ייכשל ב-timeout (30 שניות).
    cy.get('div.product-add-form div.swatch-option.text:not(.disabled):not([aria-label*="אזל"])', { timeout: 30000 })
        .then(($availableSizes) => {

            // אם הגענו לכאן, סימן שלפחות מידה אחת נמצאה
            if ($availableSizes.length === 0) {
                 // למרות שהסלקטור אמור למנוע את זה, זו בדיקת הגנה
                 cy.log("⚠️ אין מידה זמינה (0 אלמנטים נמצאו)");
                 return;
            }

            // 🖱️ לחיצה על המידה הראשונה הזמינה
            cy.wrap($availableSizes)
                .first() // לוקחים את המידה הראשונה הזמינה
                .scrollIntoView({ block: 'center' })
                .click({ force: true });
            
            cy.log(`✔️ נבחרה מידה: ${$availableSizes.first().attr('aria-label')}`);

            waitForLoader(); // מחכים לסיום טעינה לאחר בחירת מידה

            // 🛒 לחיצה על כפתור 'הוספה לעגלה'
            cy.get('#product-addtocart-button', { timeout: 20000 })
                .click({ force: true });

            waitForLoader();
            cy.log("✔️ מוצר נוסף לעגלה");
        }); 
    
    // 🔥 אין צורך ב- .catch()
};


// ======================================================
// 🔥 TEST 2: בדיקות תקינות לטופס יצירת קשר (פונקציות עזר פנימיות)
// ======================================================

// פונקציית עזר למילוי ושליחה
const fillAndSubmit = (fName, lName, mail, phoneNum, msg) => {
    // 1. ניקוי והקלדת נתונים (שימו לב: הסלקטורים מותאמים ל-ID ששלחת)
    // התיקון: בדיקה אם הערך ריק. אם כן, רק מנקים ולא מנסים להקליד (type).
    cy.get('#contact_us\\.firstname').clear();
    if (fName) cy.get('#contact_us\\.firstname').type(fName); 
    
    cy.get('#contact_us\\.lastname').clear();
    if (lName) cy.get('#contact_us\\.lastname').type(lName);
    
    cy.get('#contact_us\\.email').clear();
    if (mail) cy.get('#contact_us\\.email').type(mail);
    
    cy.get('#contact_us\\.phone').clear();
    if (phoneNum) cy.get('#contact_us\\.phone').type(phoneNum);
    
    cy.get('#contact_us\\.notes').clear();
    if (msg) cy.get('#contact_us\\.notes').type(msg);
    
    // 2. לחיצה על כפתור השליחה (שימוש בסלקטור ה-name ששלחת)
    cy.get('button[name="send"]').click({ force: true });
    
    // 3. המתנה קצרה לעדכון ה-DOM
    cy.wait(1500); 
};

// פונקציית עזר לבדיקת שגיאות
const checkErrorVisibility = (shouldBeVisible, testName) => {
    // סלקטורים נפוצים להודעות שגיאה
    const errorSelector = '.mage-error, .validation-advice, input:invalid'; 
    
    if (shouldBeVisible) {
        // מצפים ששגיאה תופיע (לפחות לאחד האלמנטים)
        // משתמשים ב-get().should() כדי להמתין להופעת השגיאה
        cy.get('body').find(errorSelector, { timeout: 5000 }).its('length').should('be.greaterThan', 0);
        cy.log(`⚠️ בדיקה עברה: ${testName} - נמצאה הודעת שגיאה כמצופה.`);
    } else {
        // מצפים שלא תופיע שגיאה
        // משתמשים ב-find().should('not.exist') לאחר שה-DOM התייצב
        cy.get('body').find(errorSelector).should('not.exist');
        cy.log(`✅ בדיקה עברה: ${testName} - לא נמצאו הודעות שגיאה.`);
    }
};

// ======================================================
// 🔥 TEST 2: בדיקות טופס יצירת קשר (4 מקרי בדיקה נפרדים)
// ======================================================

describe('📝 בדיקות תקינות לטופס יצירת קשר', () => {

    beforeEach(() => {
        // ניווט נקי לפני כל בדיקה של טופס
        cy.visit('https://www.castro.com/customer-care/contact-us', {
            failOnStatusCode: false,
            onBeforeLoad: () => {},
            onLoad: () => {}
        });
        cy.wait(2000); 
        cy.log("--- התחלת בדיקת טופס חדשה ---");
    });
    
    it('1. בדיקה תקינה: מילוי כל השדות', () => {
        fillAndSubmit("אביטל", "עטיה", "avital@example.com", "0501234567", "בדיקה אוטומטית תקינה");
        checkErrorVisibility(false, "מילוי תקין");
        cy.log("✅ בדיקה תקינה עברה בהצלחה (מצפים שהטופס נשלח).");
    });

    it('2. בדיקה כשל: שדות ריקים', () => {
        fillAndSubmit("", "", "", "", "");
        checkErrorVisibility(true, "שדות ריקים");
        cy.log("⚠️ בדיקת שדות ריקים עברה בהצלחה (נמצאה שגיאה).");
    });

    it('3. בדיקה כשל: אימייל לא תקין', () => {
        fillAndSubmit("אביטל", "עטיה", "avital@", "0501234567", "אימייל לא תקין");
        checkErrorVisibility(true, "אימייל לא תקין");
        cy.log("⚠️ בדיקת אימייל לא תקין עברה בהצלחה.");
    });

    it('4. בדיקה כשל: טלפון לא תקין', () => {
        fillAndSubmit("אביטל", "עטיה", "avital@example.com", "abcd", "טלפון לא תקין");
        checkErrorVisibility(true, "טלפון לא תקין");
        cy.log("⚠️ בדיקת טלפון לא תקין עברה בהצלחה.");
    });
});


// ======================================================
// 🛒 TEST 1: בדיקת מיון והוספת מוצרים (הבדיקה השנייה שרצה)
// ======================================================
describe('🛒 בדיקת מיון, עגלה וייצוא', () => {

    it('1. בדיקת מיון והוספת מוצרים משלוש קטגוריות', () => {

        // --------------------------------------------------
        // ⭐ שלב חדש: בדיקת מיון בקטגוריית נשים
        // --------------------------------------------------
        openCategory('נשים');
        cy.wait(2000); // Wait for products to load

        cy.log("📸 מצלם מסך: לפני מיון מחיר");
        cy.screenshot('women-category-before-sort'); 

        // Select the sorting option 'high_to_low' in select#sorter
        cy.get('select#sorter')
            .select('high_to_low', { force: true });
        
        cy.wait(3500); // Wait for products to reload after sorting
        
        cy.log("📸 מצלם מסך: אחרי מיון מחיר מגבוה לנמוך");
        cy.screenshot('women-category-after-sort'); 


        // --------------------------------------------------
        // 🛒 ממשיכים עם הוספת מוצרים (האישה הראשונה כבר מויינה)
        // --------------------------------------------------

        // נשים (ממויין)
        pickProduct(0);
        chooseSizeAndAddToCart();

        // גברים
        openCategory('גברים');
        pickProduct(1);
        chooseSizeAndAddToCart();

        // ילדים
        openCategory('ילדים');
        pickProduct(2);
        chooseSizeAndAddToCart();

        // --------------------------------------------------
        // 🛒 Cart Validation and Data Collection
        // --------------------------------------------------

        // Step A: Validate Cart Counter
        cy.get('.action.showcart .counter.qty .counter-number', { timeout: 30000 })
            .should('contain', '3')
            .log("✅ 3 products found in the top cart counter.");


        // Step B: Direct navigation to the full cart page
        cy.log("🔄 Navigating directly to the full cart page URL.");
        cy.visit('https://www.castro.com/checkout/cart/', {
            failOnStatusCode: false,
            onBeforeLoad: () => {},
            onLoad: () => {}
        });

        // Enforce hard wait 
        cy.wait(4000); 

        // 1. מוודאים שהכותרת MY BAG הופיעה בדף.
        cy.contains('MY BAG', { timeout: 30000 }).should('be.visible');

        // --------------------------------------------------
        // Step C: Collect data and final assertion
        // --------------------------------------------------
        
        // THE FINAL STABLE SELECTOR: Item container class found by inspection
        const itemContainerSelector = 'li.product-cart.castro_product_cart'; 

        cy.get(itemContainerSelector, { timeout: 30000 })
            .should('have.length', 3) 
            .then(($cartItems) => {
                const products = [];

                $cartItems.each((index, element) => {
                    const $el = Cypress.$(element);
                    
                    // Extracting data using the correct container
                    const name = $el.find('.product-name a').text().trim() || 'Name Not Found';
                    // Pulling size from SKU/Free Text
                    const size = $el.find('.product-cart-sku').text().trim().replace('מקט', '').replace('מק"ט', '').trim().split(' ').pop() || 'Size Not Found'; 
                    const qty = $el.find('.item-qty').val() || $el.find('.item-qty').text().trim() || '1';
                    const price = $el.find('.product-item-price').text().trim() || 'Price Not Found';

                    products.push({ index: index + 1, name, size, qty, price });
                });
                
                // ⭐ ייצוא הנתונים לקובץ CSV (יפתח כמו אקסל)
                const csvData = convertToCSV(products);
                cy.writeFile('cypress/downloads/cart_data.csv', csvData);
                cy.log('✅ Cart data exported to: cypress/downloads/cart_data.csv');
            });

        cy.screenshot('cart-summary');
    });
});
});