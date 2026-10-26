'use client';

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  console.error(error);
  return (
    <html lang="vi">
      <body
        style={{
          alignItems: 'center',
          display: 'flex',
          fontFamily: 'system-ui, sans-serif',
          justifyContent: 'center',
          minHeight: '100vh',
          padding: '2rem',
        }}
      >
        <div style={{ maxWidth: '32rem', textAlign: 'center' }}>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>
            Không thể tải ứng dụng
          </h1>
          <p style={{ color: '#666', marginBottom: '1.5rem' }}>
            Đã xảy ra lỗi nghiêm trọng. Vui lòng tải lại trang.
          </p>
          <button
            onClick={reset}
            style={{
              border: '1px solid #ccc',
              borderRadius: '0.5rem',
              cursor: 'pointer',
              padding: '0.5rem 1rem',
            }}
            type="button"
          >
            Thử lại
          </button>
        </div>
      </body>
    </html>
  );
}
