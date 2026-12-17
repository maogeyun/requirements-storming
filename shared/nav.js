(function () {
  var page = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.site-links a').forEach(function (a) {
    var href = a.getAttribute('href');
    if (href === page || (page === '' && href === 'index.html')) {
      a.classList.add('active');
    }
  });

  var nav = document.querySelector('.site-nav');
  var brand = nav && nav.querySelector('.site-brand');
  if (nav && brand && !nav.querySelector('.site-status')) {
    var status = document.createElement('span');
    status.className = 'site-status';
    status.setAttribute('role', 'status');
    status.innerHTML =
      '<span class="site-status-dot" aria-hidden="true"></span>' +
      '<span class="site-status-full">研发中 · 敬请期待上线</span>' +
      '<span class="site-status-short">敬请期待</span>';
    brand.insertAdjacentElement('afterend', status);
  }
})();
